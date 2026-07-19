import "server-only";

import { and, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { products, saleItems, sales } from "@/lib/db/schema";

export type ReportRange = "month" | "3m" | "year" | "all";

export const RANGE_OPTIONS: { value: ReportRange; label: string }[] = [
  { value: "month", label: "This month" },
  { value: "3m", label: "Last 3 months" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

/** Resolve a range key into an inclusive [start, end] window (end = now). */
export function resolveRange(range: ReportRange): { start: Date | null } {
  const now = new Date();
  switch (range) {
    case "month":
      return { start: new Date(now.getFullYear(), now.getMonth(), 1) };
    case "3m":
      return { start: new Date(now.getFullYear(), now.getMonth() - 2, 1) };
    case "year":
      return { start: new Date(now.getFullYear(), 0, 1) };
    case "all":
    default:
      return { start: null };
  }
}

export type ProductProfitRow = {
  productId: string;
  name: string;
  unit: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  profit: number;
  margin: number; // %
};

export async function getProfitByProduct(range: ReportRange) {
  const { start } = resolveRange(range);
  const where = start ? and(gte(sales.soldAt, start)) : undefined;

  const rows = await db
    .select({
      productId: saleItems.productId,
      name: products.name,
      unit: products.unit,
      unitsSold: sql<number>`coalesce(sum(${saleItems.qty}),0)::float`,
      revenue: sql<number>`coalesce(sum(${saleItems.lineRevenue}),0)::float`,
      cogs: sql<number>`coalesce(sum(${saleItems.lineCogs}),0)::float`,
      profit: sql<number>`coalesce(sum(${saleItems.lineRevenue} - ${saleItems.lineCogs}),0)::float`,
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .innerJoin(products, eq(saleItems.productId, products.id))
    .where(where)
    .groupBy(saleItems.productId, products.name, products.unit)
    .orderBy(
      desc(sql`sum(${saleItems.lineRevenue} - ${saleItems.lineCogs})`),
    );

  const result: ProductProfitRow[] = rows.map((r) => ({
    ...r,
    margin: r.revenue > 0 ? (r.profit / r.revenue) * 100 : 0,
  }));

  const totals = result.reduce(
    (acc, r) => ({
      unitsSold: acc.unitsSold + r.unitsSold,
      revenue: acc.revenue + r.revenue,
      cogs: acc.cogs + r.cogs,
      profit: acc.profit + r.profit,
    }),
    { unitsSold: 0, revenue: 0, cogs: 0, profit: 0 },
  );

  const margin = totals.revenue > 0 ? (totals.profit / totals.revenue) * 100 : 0;
  const maxProfit = Math.max(1, ...result.map((r) => Math.abs(r.profit)));

  return { rows: result, totals: { ...totals, margin }, maxProfit };
}
