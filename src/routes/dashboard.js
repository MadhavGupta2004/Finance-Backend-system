import { Router } from "express";
import { UserRole } from "@prisma/client";
import { requireAuth, requireRoles } from "../middleware/auth.js";
import * as dashboardService from "../services/dashboardService.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  "/overview",
  requireRoles(UserRole.VIEWER, UserRole.ANALYST, UserRole.ADMIN),
  async (_req, res, next) => {
    try {
      const data = await dashboardService.viewerDashboard();
      res.json(data);
    } catch (e) {
      next(e);
    }
  }
);

dashboardRouter.get(
  "/insights",
  requireRoles(UserRole.ANALYST, UserRole.ADMIN),
  async (_req, res, next) => {
    try {
      const data = await dashboardService.fullInsights();
      res.json(data);
    } catch (e) {
      next(e);
    }
  }
);
