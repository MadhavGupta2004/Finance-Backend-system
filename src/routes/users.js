import { Router } from "express";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { requireAuth, requireRoles } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { prisma } from "../lib/prisma.js";
import { userCreateSchema, userUpdateSchema } from "../schemas.js";

export const usersRouter = Router();

usersRouter.use(requireAuth, requireRoles(UserRole.ADMIN));

function serializeUser(u) {
  return {
    id: u.id,
    email: u.email,
    full_name: u.fullName,
    role: u.role.toLowerCase(),
    is_active: u.isActive,
    created_at: u.createdAt.toISOString(),
  };
}

function mapRole(r) {
  switch (r) {
    case "admin":
      return UserRole.ADMIN;
    case "analyst":
      return UserRole.ANALYST;
    default:
      return UserRole.VIEWER;
  }
}

usersRouter.get("/", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { id: "asc" } });
    res.json(users.map(serializeUser));
  } catch (e) {
    next(e);
  }
});

usersRouter.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(serializeUser(user));
  } catch (e) {
    next(e);
  }
});

usersRouter.post("/", validateBody(userCreateSchema), async (req, res, next) => {
  try {
    const { email, fullName, password, role, isActive } = req.body;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return res.status(409).json({ message: "Email already registered" });
    }
    const user = await prisma.user.create({
      data: {
        email,
        fullName,
        password: await bcrypt.hash(password, 10),
        role: mapRole(role),
        isActive,
      },
    });
    res.status(201).json(serializeUser(user));
  } catch (e) {
    next(e);
  }
});

usersRouter.patch("/:id", validateBody(userUpdateSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: "User not found" });

    const { fullName, role, isActive, password } = req.body;
    const data = {};
    if (fullName != null) data.fullName = fullName;
    if (role != null) data.role = mapRole(role);
    if (isActive != null) data.isActive = isActive;
    if (password != null) data.password = await bcrypt.hash(password, 10);

    const user = await prisma.user.update({ where: { id }, data });
    res.json(serializeUser(user));
  } catch (e) {
    next(e);
  }
});
