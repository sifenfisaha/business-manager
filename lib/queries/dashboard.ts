import "server-only";

import { and, desc, gte, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  expenses,
  materials,
  productions,
  products,
  purchases,
  sales,
} from "@/lib/db/schema";

function startOfMonth(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function monthsAgo(n: number): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() - n, 1);
}

export type TrendPoint = {
  month: string; // "YYYY-MM"
  label: string; // "Jul"
  revenue: number;
  profit: number;
};

export async function getDashboardData() {
  const monthStart = startOfMonth();
  const trendStart = monthsAgo(5); // current + previous 5 = 6 buckets

  const salesAgg = db
    .select({
      revenue: sql<number>`coalesce(sum(${sales.totalRevenue}),0)::float`,
      cogs: sql<number>`coalesce(sum(${sales.totalCogs}),0)::float`,
      profit: sql<number>`coalesce(sum(${sales.profit}),0)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(sales);

  const salesAggMonth = db
    .select({
      revenue: sql<number>`coalesce(sum(${sales.totalRevenue}),0)::float`,
      cogs: sql<number>`coalesce(sum(${sales.totalCogs}),0)::float`,
      profit: sql<number>`coalesce(sum(${sales.profit}),0)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(sales)
    .where(gte(sales.soldAt, monthStart));

  const expenseAll = db
    .select({ total: sql<number>`coalesce(sum(${expenses.amount}),0)::float` })
    .from(expenses);

  const expenseMonth = db
    .select({ total: sql<number>`coalesce(sum(${expenses.amount}),0)::float` })
    .from(expenses)
    .where(gte(expenses.spentAt, monthStart));

  const materialValue = db
    .select({
      value: sql<number>`coalesce(sum(${materials.stockQty} * ${materials.avgCost}),0)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(materials);

  const productValue = db
    .select({
      value: sql<number>`coalesce(sum(${products.stockQty} * ${products.avgCost}),0)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(products);

  const trendRows = db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${sales.soldAt}), 'YYYY-MM')`,
      revenue: sql<number>`coalesce(sum(${sales.totalRevenue}),0)::float`,
      profit: sql<number>`coalesce(sum(${sales.profit}),0)::float`,
    })
    .from(sales)
    .where(gte(sales.soldAt, trendStart))
    .groupBy(sql`date_trunc('month', ${sales.soldAt})`)
    .orderBy(sql`date_trunc('month', ${sales.soldAt})`);

  const lowStock = db
    .select({
      id: materials.id,
      name: materials.name,
      unit: materials.unit,
      stockQty: materials.stockQty,
      reorderLevel: materials.reorderLevel,
    })
    .from(materials)
    .where(
      and(
        sql`${materials.reorderLevel} > 0`,
        sql`${materials.stockQty} <= ${materials.reorderLevel}`,
      ),
    )
    .orderBy(materials.stockQty)
    .limit(6);

  const recentSales = db.query.sales.findMany({
    orderBy: [desc(sales.soldAt), desc(sales.createdAt)],
    limit: 5,
    with: { items: { with: { product: true } } },
  });

  const recentPurchases = db.query.purchases.findMany({
    orderBy: [desc(purchases.purchasedAt), desc(purchases.createdAt)],
    limit: 5,
    with: { supplier: true, items: true },
  });

  const recentProduction = db.query.productions.findMany({
    orderBy: [desc(productions.producedAt), desc(productions.createdAt)],
    limit: 5,
    with: { product: true },
  });

  const [
    [sAll],
    [sMonth],
    [eAll],
    [eMonth],
    [matVal],
    [prodVal],
    trend,
    low,
    rSales,
    rPurchases,
    rProduction,
  ] = await Promise.all([
    salesAgg,
    salesAggMonth,
    expenseAll,
    expenseMonth,
    materialValue,
    productValue,
    trendRows,
    lowStock,
    recentSales,
    recentPurchases,
    recentProduction,
  ]);

  // Build a continuous 6-month trend, filling gaps with zeros.
  const byMonth = new Map(trend.map((t) => [t.month, t]));
  const points: TrendPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = monthsAgo(i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const found = byMonth.get(key);
    points.push({
      month: key,
      label: d.toLocaleDateString("en-US", { month: "short" }),
      revenue: found?.revenue ?? 0,
      profit: found?.profit ?? 0,
    });
  }

  const inventoryValue = (matVal?.value ?? 0) + (prodVal?.value ?? 0);
  const grossProfit = sAll.profit;
  const netProfit = grossProfit - eAll.total;
  const grossProfitMonth = sMonth.profit;
  const netProfitMonth = grossProfitMonth - eMonth.total;

  return {
    allTime: {
      revenue: sAll.revenue,
      cogs: sAll.cogs,
      grossProfit,
      expenses: eAll.total,
      netProfit,
      salesCount: sAll.count,
    },
    month: {
      revenue: sMonth.revenue,
      cogs: sMonth.cogs,
      grossProfit: grossProfitMonth,
      expenses: eMonth.total,
      netProfit: netProfitMonth,
      salesCount: sMonth.count,
    },
    inventory: {
      value: inventoryValue,
      materialValue: matVal?.value ?? 0,
      productValue: prodVal?.value ?? 0,
      materialCount: matVal?.count ?? 0,
      productCount: prodVal?.count ?? 0,
    },
    trend: points,
    lowStock: low,
    recentSales: rSales,
    recentPurchases: rPurchases,
    recentProduction: rProduction,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
