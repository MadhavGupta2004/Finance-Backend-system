import { prisma } from "../lib/prisma.js";
import { verifyToken } from "../util/token.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.toLowerCase().startsWith("bearer ")) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  const raw = header.slice(7).trim();
  const payload = verifyToken(raw);
  if (!payload?.sub) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
  const id = Number(payload.sub);
  if (!Number.isFinite(id)) {
    return res.status(401).json({ message: "Invalid token subject" });
  }
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    return res.status(401).json({ message: "User not found" });
  }
  if (!user.isActive) {
    return res.status(403).json({ message: "User account is inactive" });
  }
  req.user = user;
  next();
}

/** @param {...import("@prisma/client").UserRole} roles */
export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Insufficient permissions",
        required: roles,
      });
    }
    next();
  };
}
