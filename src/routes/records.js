import { Router } from "express";
import { EntryType, UserRole } from "@prisma/client";
import { requireAuth, requireRoles } from "../middleware/auth.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import {
  recordCreateSchema,
  recordListQuerySchema,
  recordUpdateSchema,
} from "../schemas.js";
import * as recordService from "../services/recordsService.js";
import { toMoneyString } from "../util/money.js";

export const recordsRouter = Router();

recordsRouter.use(requireAuth);

function mapEntryType(t) {
  return t === "expense" ? EntryType.EXPENSE : EntryType.INCOME;
}

function serializeRecord(r) {
  return {
    id: r.id,
    amount: toMoneyString(r.amount),
    type: r.type === EntryType.INCOME ? "income" : "expense",
    category: r.category,
    occurred_on: r.occurredOn.toISOString().slice(0, 10),
    description: r.description,
    created_by_id: r.createdById,
    created_at: r.createdAt.toISOString(),
    updated_at: r.updatedAt.toISOString(),
  };
}

recordsRouter.get(
  "/",
  requireRoles(UserRole.ANALYST, UserRole.ADMIN),
  validateQuery(recordListQuerySchema),
  async (req, res, next) => {
    try {
      const q = req.query;
      const filters = {
        dateFrom: q.date_from,
        dateTo: q.date_to,
        category: q.category,
        type: q.type != null ? mapEntryType(q.type) : undefined,
        search: q.search,
      };
      const { items, total } = await recordService.listRecords(
        filters,
        q.page,
        q.page_size
      );
      res.json({
        items: items.map(serializeRecord),
        total,
        page: q.page,
        page_size: q.page_size,
      });
    } catch (e) {
      next(e);
    }
  }
);

recordsRouter.get(
  "/:id",
  requireRoles(UserRole.ANALYST, UserRole.ADMIN),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid record id" });
      }
      const r = await recordService.getRecordById(id);
      if (!r) return res.status(404).json({ message: "Record not found" });
      res.json(serializeRecord(r));
    } catch (e) {
      next(e);
    }
  }
);

recordsRouter.post(
  "/",
  requireRoles(UserRole.ADMIN),
  validateBody(recordCreateSchema),
  async (req, res, next) => {
    try {
      const b = req.body;
      const r = await recordService.createRecord({
        amount: b.amount,
        type: mapEntryType(b.type),
        category: b.category,
        occurredOn: b.occurredOn,
        description: b.description,
        createdById: req.user.id,
      });
      res.status(201).json(serializeRecord(r));
    } catch (e) {
      next(e);
    }
  }
);

recordsRouter.patch(
  "/:id",
  requireRoles(UserRole.ADMIN),
  validateBody(recordUpdateSchema),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        return res.status(400).json({ message: "Invalid record id" });
      }
      const existing = await recordService.getRecordById(id);
      if (!existing) return res.status(404).json({ message: "Record not found" });
      const b = req.body;
      const r = await recordService.updateRecord(id, {
        amount: b.amount,
        type: b.type != null ? mapEntryType(b.type) : undefined,
        category: b.category,
        occurredOn: b.occurredOn,
        description: b.description,
      });
      res.json(serializeRecord(r));
    } catch (e) {
      next(e);
    }
  }
);

recordsRouter.delete("/:id", requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid record id" });
    }
    const existing = await recordService.getRecordById(id);
    if (!existing) return res.status(404).json({ message: "Record not found" });
    await recordService.softDeleteRecord(id);
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});
