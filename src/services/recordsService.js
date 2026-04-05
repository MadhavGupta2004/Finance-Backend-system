import { prisma } from "../lib/prisma.js";
import { roundMoney } from "../util/money.js";

/** @typedef {import("@prisma/client").Prisma} Prisma */
/** @typedef {import("@prisma/client").EntryType} EntryType */

const notDeleted = { deletedAt: null };

/**
 * @param {object} filters
 * @param {Date} [filters.dateFrom]
 * @param {Date} [filters.dateTo]
 * @param {string} [filters.category]
 * @param {import("@prisma/client").EntryType} [filters.type]
 * @param {string} [filters.search]
 * @param {number} page
 * @param {number} pageSize
 */
export async function listRecords(filters, page, pageSize) {
  const where = { ...notDeleted };
  if (filters.dateFrom) {
    where.occurredOn = { ...where.occurredOn, gte: filters.dateFrom };
  }
  if (filters.dateTo) {
    where.occurredOn = { ...where.occurredOn, lte: filters.dateTo };
  }
  if (filters.category) {
    where.category = { contains: filters.category };
  }
  if (filters.type) {
    where.type = filters.type;
  }
  if (filters.search) {
    const s = filters.search;
    where.OR = [
      { description: { contains: s } },
      { category: { contains: s } },
    ];
  }

  const [total, items] = await prisma.$transaction([
    prisma.financialRecord.count({ where }),
    prisma.financialRecord.findMany({
      where,
      orderBy: [{ occurredOn: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { items, total };
}

export async function getRecordById(id) {
  return prisma.financialRecord.findFirst({
    where: { id, ...notDeleted },
  });
}

export async function createRecord(data) {
  return prisma.financialRecord.create({
    data: {
      amount: roundMoney(data.amount),
      type: data.type,
      category: data.category,
      occurredOn: data.occurredOn,
      description: data.description ?? null,
      createdById: data.createdById ?? null,
    },
  });
}

export async function updateRecord(id, data) {
  return prisma.financialRecord.update({
    where: { id },
    data: {
      ...(data.amount != null ? { amount: roundMoney(data.amount) } : {}),
      ...(data.type != null ? { type: data.type } : {}),
      ...(data.category != null ? { category: data.category } : {}),
      ...(data.occurredOn != null ? { occurredOn: data.occurredOn } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
    },
  });
}

export async function softDeleteRecord(id) {
  return prisma.financialRecord.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
