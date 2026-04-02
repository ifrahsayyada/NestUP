import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authenticate, requireAdmin, AuthRequest } from "../middleware/auth";
import { wouldCreateCycle } from "../services/dependency.service";

const router = Router();
router.use(authenticate);

router.get("/", async (_req: AuthRequest, res: Response) => {
  const deps = await prisma.dependency.findMany({
    include: {
      predecessor: { select: { id: true, title: true, progress: true, status: true } },
      successor: { select: { id: true, title: true, progress: true, status: true } },
    },
  });
  res.json(deps);
});

router.post("/", requireAdmin, async (req: AuthRequest, res: Response) => {
  const { predecessorId, successorId, type, threshold } = req.body as {
    predecessorId: string;
    successorId: string;
    type: string;
    threshold?: number;
  };
  const thresh = threshold ?? 100;

  if (!predecessorId || !successorId || !type) {
    res.status(400).json({ error: "predecessorId, successorId, type required" });
    return;
  }
  if (!["partial", "full"].includes(type)) {
    res.status(400).json({ error: "type must be 'partial' or 'full'" });
    return;
  }
  if (thresh < 0 || thresh > 100) {
    res.status(400).json({ error: "threshold must be between 0 and 100" });
    return;
  }

  const [pred, succ] = await Promise.all([
    prisma.workItem.findUnique({ where: { id: predecessorId } }),
    prisma.workItem.findUnique({ where: { id: successorId } }),
  ]);
  if (!pred || !succ) {
    res.status(404).json({ error: "One or both work items not found" });
    return;
  }

  const hasCycle = await wouldCreateCycle(predecessorId, successorId);
  if (hasCycle) {
    res.status(400).json({
      error: "🚫 Circular dependency detected — this would create a cycle.",
    });
    return;
  }

  const existing = await prisma.dependency.findUnique({
    where: { predecessorId_successorId: { predecessorId, successorId } },
  });
  if (existing) {
    res.status(409).json({ error: "Dependency already exists" });
    return;
  }

  const dep = await prisma.dependency.create({
    data: {
      predecessorId,
      successorId,
      type,
      threshold: type === "full" ? 100 : thresh,
    },
    include: {
      predecessor: { select: { id: true, title: true, progress: true, status: true } },
      successor: { select: { id: true, title: true, progress: true, status: true } },
    },
  });

  res.status(201).json(dep);
});

router.delete("/:id", requireAdmin, async (req: AuthRequest, res: Response) => {
  const dep = await prisma.dependency.findUnique({ where: { id: req.params.id } });
  if (!dep) { res.status(404).json({ error: "Dependency not found" }); return; }
  await prisma.dependency.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export default router;
