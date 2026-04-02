import { Router, Response } from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import prisma from "../lib/prisma";

const router = Router();

const hash = (pw: string) =>
  crypto.createHash("sha256").update(pw).digest("hex");

router.post("/register", async (req, res: Response) => {
  const { email, password, role = "member", skills = [] } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }
  const user = await prisma.user.create({
    data: {
      email,
      password_hash: hash(password),
      role,
      skills: {
        create: (skills as string[]).map((s) => ({ skill: s })),
      },
    },
    include: { skills: true },
  });
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET as string,
    { expiresIn: "7d" }
  );
  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, role: user.role,      skills: user.skills.map((s: { skill: string }) => s.skill) },
  });
});

router.post("/login", async (req, res: Response) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({
    where: { email },
    include: { skills: true },
  });
  if (!user || user.password_hash !== hash(password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET as string,
    { expiresIn: "7d" }
  );
  res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role, skills: user.skills.map((s: { skill: string }) => s.skill) },
  });
});

export default router;
