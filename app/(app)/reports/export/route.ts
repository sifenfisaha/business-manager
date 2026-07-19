import { getCurrentUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import {
  getProfitByProduct,
  RANGE_OPTIONS,
  type ReportRange,
} from "@/lib/queries/reports";

const VALID_RANGES = new Set(RANGE_OPTIONS.map((o) => o.value));

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const url = new URL(request.url);
  const param = url.searchParams.get("range");
  const range: ReportRange = VALID_RANGES.has(param as ReportRange)
    ? (param as ReportRange)
    : "3m";

  const { rows, totals } = await getProfitByProduct(range);

  const header = [
    "Product",
    "Units sold",
    "Unit",
    "Revenue (Br)",
    "COGS (Br)",
    "Profit (Br)",
    "Margin (%)",
  ];
  const body = rows.map((r) => [
    r.name,
    r.unitsSold,
    r.unit,
    r.revenue.toFixed(2),
    r.cogs.toFixed(2),
    r.profit.toFixed(2),
    r.margin.toFixed(1),
  ]);
  const totalRow = [
    "Total",
    totals.unitsSold,
    "",
    totals.revenue.toFixed(2),
    totals.cogs.toFixed(2),
    totals.profit.toFixed(2),
    totals.margin.toFixed(1),
  ];

  const csv = toCsv([header, ...body, totalRow]);
  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="profit-by-product-${range}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
