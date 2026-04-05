import { EntryType } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { toMoneyString } from "../util/money.js";

const notDeleted = { deletedAt: null };

function parseMoney(v) {
  return Number(toMoneyString(v));
}

export async function getSummary() {
  const rows = await prisma.financialRecord.findMany({
    where: notDeleted,
    select: { amount: true, type: true },
  });
  let income = 0;
  let expense = 0;
  for (const r of rows) {
    const n = parseMoney(r.amount);
    if (r.type === EntryType.INCOME) income += n;
    else expense += n;
  }
  return {
    total_income: income.toFixed(2),
    total_expense: expense.toFixed(2),
    net_balance: (income - expense).toFixed(2),
    record_count: rows.length,
  };
}

export async function getCategoryTotals() {
  const rows = await prisma.financialRecord.findMany({
    where: notDeleted,
    select: { amount: true, type: true, category: true },
  });
  /** @type {Map<string, { income: number; expense: number }>} */
  const map = new Map();
  for (const r of rows) {
    const cur = map.get(r.category) || { income: 0, expense: 0 };
    const n = parseMoney(r.amount);
    if (r.type === EntryType.INCOME) cur.income += n;
    else cur.expense += n;
    map.set(r.category, cur);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([category, v]) => ({
      category,
      total_income: v.income.toFixed(2),
      total_expense: v.expense.toFixed(2),
      net: (v.income - v.expense).toFixed(2),
    }));
}

export async function getRecentActivity(limit = 10) {
  const lim = Math.min(Math.max(limit, 1), 50);
  const rows = await prisma.financialRecord.findMany({
    where: notDeleted,
    orderBy: [{ occurredOn: "desc" }, { id: "desc" }],
    take: lim,
  });
  return rows.map((r) => ({
    id: r.id,
    amount: toMoneyString(r.amount),
    type: r.type === EntryType.INCOME ? "income" : "expense",
    category: r.category,
    occurred_on: r.occurredOn.toISOString().slice(0, 10),
    description: r.description,
  }));
}

function weekStart(d) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = x.getUTCDay();
  const diff = (day + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x.toISOString().slice(0, 10);
}

function monthStart(d) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

/**
 * @param {'week' | 'month'} granularity
 * @param {number} numPeriods
 */
export async function getPeriodTrends(granularity, numPeriods) {
  const rows = await prisma.financialRecord.findMany({
    where: notDeleted,
    select: { amount: true, type: true, occurredOn: true },
  });
  if (!rows.length) return [];

  const today = new Date();
  if (granularity === "week") {
    const end = new Date(weekStart(today) + "T00:00:00.000Z");
    /** @type {string[]} */
    const keys = [];
    for (let i = numPeriods - 1; i >= 0; i--) {
      const dt = new Date(end);
      dt.setUTCDate(dt.getUTCDate() - i * 7);
      keys.push(dt.toISOString().slice(0, 10));
    }
    /** @type {Record<string, { income: number; expense: number }>} */
    const buckets = Object.fromEntries(keys.map((k) => [k, { income: 0, expense: 0 }]));
    for (const r of rows) {
      const k = weekStart(r.occurredOn);
      if (k in buckets) {
        const n = parseMoney(r.amount);
        if (r.type === EntryType.INCOME) buckets[k].income += n;
        else buckets[k].expense += n;
      }
    }
    return keys.map((period_start) => ({
      period_start,
      income: buckets[period_start].income.toFixed(2),
      expense: buckets[period_start].expense.toFixed(2),
      net: (buckets[period_start].income - buckets[period_start].expense).toFixed(2),
    }));
  }

  /** @type {string[]} */
  const months = [];
  let y = today.getUTCFullYear();
  let m = today.getUTCMonth();
  for (let i = 0; i < numPeriods; i++) {
    months.push(new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10));
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  months.reverse();
  /** @type {Record<string, { income: number; expense: number }>} */
  const mb = Object.fromEntries(months.map((k) => [k, { income: 0, expense: 0 }]));
  for (const r of rows) {
    const k = monthStart(r.occurredOn);
    if (k in mb) {
      const n = parseMoney(r.amount);
      if (r.type === EntryType.INCOME) mb[k].income += n;
      else mb[k].expense += n;
    }
  }
  return months.map((period_start) => ({
    period_start,
    income: mb[period_start].income.toFixed(2),
    expense: mb[period_start].expense.toFixed(2),
    net: (mb[period_start].income - mb[period_start].expense).toFixed(2),
  }));
}

export async function viewerDashboard() {
  return {
    summary: await getSummary(),
    category_totals: await getCategoryTotals(),
    recent_activity: await getRecentActivity(10),
  };
}

export async function fullInsights() {
  return {
    summary: await getSummary(),
    category_totals: await getCategoryTotals(),
    recent_activity: await getRecentActivity(15),
    weekly_trends: await getPeriodTrends("week", 8),
    monthly_trends: await getPeriodTrends("month", 12),
  };
}
