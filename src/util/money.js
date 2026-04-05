/** @param {import("@prisma/client/runtime/library").Decimal | { toString(): string } | number | string} v */
export function toMoneyString(v) {
  if (v == null) return "0";
  if (typeof v === "number") return (Math.round(v * 100) / 100).toFixed(2);
  return v.toString();
}

export function roundMoney(n) {
  return Math.round(Number(n) * 100) / 100;
}
