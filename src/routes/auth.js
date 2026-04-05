import { Router } from "express";
import bcrypt from "bcryptjs";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { prisma } from "../lib/prisma.js";
import { loginSchema } from "../schemas.js";
import { signToken } from "../util/token.js";

export const authRouter = Router();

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

authRouter.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Incorrect email or password" });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: "Account is inactive" });
    }
    const access_token = signToken(user.id, user.role);
    return res.json({ access_token, token_type: "bearer" });
  } catch (e) {
    next(e);
  }
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json(serializeUser(req.user));
});
