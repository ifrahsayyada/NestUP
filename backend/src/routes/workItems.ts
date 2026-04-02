import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authenticate, requireAdmin, AuthRequest } from "../middleware/auth";
import { cascadeUnblock } from "../services/dependency.service";

const router = Router();
router.use(authenticate);

const includeAll = {
  assignee: { select: { id: true, email: true, role: true } },
  skills: true,
  blocking: {
    include: {
      successor: { select: { id: true, title: true, status: true } },
    },
  },
  blockedBy: {
    include: {
      predecessor: { select: { id: true, title: true, status: true, progress: true } },
    },
  },
};

router.get("/", async (req: AuthRequest, res: Response) => {
  const where =
    req.user!.role === "admin" ? {} : { assigneeId: req.user!.id };
  const items = await prisma.workItem.findMany({
    where,
    include: includeAll,
    orderBy: { title: "asc" },
  });
  res.json(items);
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  const item = await prisma.workItem.findUnique({
    where: { id: req.params.id },
    include: includeAll,
  });
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  if (req.user!.role !== "admin" && item.assigneeId !== req.user!.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  res.json(item);
});

router.post("/", requireAdmin, async (req: AuthRequest, res: Response) => {
  const { title, description, priority, assigneeId, skills = [] } = req.body as {
    title: string;
    description: string;
    priority: string;
    assigneeId: string;
    skills: string[];
  };
  if (!title || !description || !priority || !assigneeId) {
    res.status(400).json({ error: "title, description, priority, assigneeId required" });
    return;
  }
  const item = await prisma.workItem.create({
    data: {
      title,
      description,
      priority,
      assigneeId,
      status: "blocked",
      progress: 0,
      skills: { create: skills.map((s) => ({ skill: s })) },
    },
    include: includeAll,
  });
  res.status(201).json(item);
});

router.patch("/:id", async (req: AuthRequest, res: Response) => {
  const item = await prisma.workItem.findUnique({ where: { id: req.params.id } });
  if (!item) { res.status(404).json({ error: "Not found" }); return; }
  if (req.user!.role !== "admin" && item.assigneeId !== req.user!.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { progress, status, blockedReason } = req.body as {
    progress?: number;
    status?: string;
    blockedReason?: string;
  };

  let newProgress = item.progress;
  let newStatus = item.status;
  let newBlockedReason: string | null = item.blockedReason;

  if (progress !== undefined) newProgress = Math.max(0, Math.min(100, Number(progress)));
  if (status !== undefined) newStatus = status;
  if (blockedReason !== undefined) newBlockedReason = blockedReason;
  if (newProgress === 100) newStatus = "done";

  const updated = await prisma.workItem.update({
    where: { id: req.params.id },
    data: {
      progress: newProgress,
      status: newStatus,
      blockedReason: newBlockedReason,
    },
    include: includeAll,
  });

  await cascadeUnblock(updated.id);
  res.json(updated);
});

router.delete("/:id", requireAdmin, async (req: AuthRequest, res: Response) => {
  await prisma.dependency.deleteMany({
    where: { OR: [{ predecessorId: req.params.id }, { successorId: req.params.id }] },
  });
  await prisma.workItemSkill.deleteMany({ where: { workItemId: req.params.id } });
  await prisma.workItem.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
