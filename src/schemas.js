import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email().transform((s) => s.toLowerCase().trim()),
  password: z.string().min(1).max(128),
});

const roleEnum = z.enum(["viewer", "analyst", "admin"]);

export const userCreateSchema = z.object({
  email: z.string().email().transform((s) => s.toLowerCase().trim()),
  fullName: z.string().min(1).max(255).transform((s) => s.trim()),
  password: z.string().min(8).max(128),
  role: roleEnum.default("viewer"),
  isActive: z.boolean().default(true),
});

export const userUpdateSchema = z
  .object({
    fullName: z.string().min(1).max(255).transform((s) => s.trim()).optional(),
    role: roleEnum.optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).max(128).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "At least one field required" });

const entryType = z.enum(["income", "expense"]);

const money = z.coerce
  .number()
  .positive()
  .refine((n) => Number.isFinite(n), { message: "Invalid amount" });

export const recordCreateSchema = z.object({
  amount: money,
  type: entryType,
  category: z.string().min(1).max(120).transform((s) => s.trim()),
  occurredOn: z.coerce.date(),
  description: z.string().max(4000).optional().nullable(),
});

export const recordUpdateSchema = z
  .object({
    amount: money.optional(),
    type: entryType.optional(),
    category: z.string().min(1).max(120).transform((s) => s.trim()).optional(),
    occurredOn: z.coerce.date().optional(),
    description: z.string().max(4000).optional().nullable(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: "At least one field required" });

export const recordListQuerySchema = z.object({
  date_from: z.coerce.date().optional(),
  date_to: z.coerce.date().optional(),
  category: z.string().optional(),
  type: entryType.optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
});
