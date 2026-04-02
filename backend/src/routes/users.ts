import { Router, Response } from "express";
import { User, UserSkill, WorkItem } from "@prisma/client";
import prisma from "../lib/prisma";
import { authenticate, requireAdmin, AuthRequest } from "../middleware/auth";

type UserWithSkillsAndItems = User & {
  skills: UserSkill[];
  workItems: Pick<WorkItem, "id" | "title" | "status" | "priority" | "progress">[];
};

const router = Router();
router.use(authenticate, requireAdmin);

router.get("/", async (_req, res: Response) => {
  const users = await prisma.user.findMany({
    include: { skills: true },
    orderBy: { email: "asc" },
  });
  res.json(
    users.map((u: User & { skills: UserSkill[] }) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      skills: u.skills.map((s: UserSkill) => s.skill),
    }))
  );
});

router.get("/workload", async (_req, res: Response) => {
  const members = await prisma.user.findMany({
    where: { role: "member" },
    include: {
      skills: true,
      workItems: {
        select: { id: true, title: true, status: true, priority: true, progress: true },
      },
    },
  });
  const workload = (members as UserWithSkillsAndItems[]).map((m) => ({
    id: m.id,
    email: m.email,
    skills: m.skills.map((s: UserSkill) => s.skill),
    totalTasks: m.workItems.length,
    blocked: m.workItems.filter((w) => w.status === "blocked").length,
    inProgress: m.workItems.filter((w) => w.status === "in-progress").length,
    done: m.workItems.filter((w) => w.status === "done").length,
    tasks: m.workItems,
  }));
  res.json(workload);
});

export default router;
