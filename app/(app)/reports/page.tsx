import {
  ArrowUpRight,
  BarChart3,
  Crown,
  Download,
  Percent,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/stat-card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { formatBirr, formatPercent, formatQty } from "@/lib/format";
import {
  getProfitByProduct,
  RANGE_OPTIONS,
  type ReportRange,
} from "@/lib/queries/reports";
import { cn } from "@/lib/utils";

export const metadata = { title: "Reports" };

const VALID_RANGES = new Set(RANGE_OPTIONS.map((o) => o.value));

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range: rangeParam } = await searchParams;
  const range: ReportRange = VALID_RANGES.has(rangeParam as ReportRange)
    ? (rangeParam as ReportRange)
    : "3m";

  const { rows, totals, maxProfit } = await getProfitByProduct(range);
  const rangeLabel =
    RANGE_OPTIONS.find((o) => o.value === range)?.label ?? "Last 3 months";
  const topProduct = rows[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Which products actually make you money. Profit here is revenue minus the real cost of goods sold."
        action={
          <div className="flex items-center gap-2">
            <a
              href={`/reports/export?range=${range}`}
              download
              className={buttonClasses("outline", "md")}
            >
              <Download className="size-4" />
              Export CSV
            </a>
            <ButtonLink href="/sales/new">
              <TrendingUp className="size-4" />
              Record sale
            </ButtonLink>
          </div>
        }
      />

      {/* Period filter */}
      <div className="flex flex-wrap gap-1.5">
        {RANGE_OPTIONS.map((opt) => {
          const active = opt.value === range;
          return (
            <Link
              key={opt.value}
              href={`/reports?range=${opt.value}`}
              className={cn(
                "focus-ring rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border-strong bg-surface text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              {opt.label}
            </Link>
          );
        })}
      </div>

      {/* Summary KPIs for the selected period */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Revenue"
          value={formatBirr(totals.revenue)}
          sub={rangeLabel}
          icon={TrendingUp}
          tone="accent"
        />
        <StatCard
          label="Cost of goods sold"
          value={formatBirr(totals.cogs)}
          sub={`${formatQty(totals.unitsSold)} units sold`}
          icon={Wallet}
        />
        <StatCard
          label="Gross profit"
          value={formatBirr(totals.profit)}
          sub={rangeLabel}
          icon={ArrowUpRight}
          tone={totals.profit >= 0 ? "positive" : "negative"}
          valueClassName={
            totals.profit >= 0 ? "text-positive" : "text-negative"
          }
        />
        <StatCard
          label="Overall margin"
          value={formatPercent(totals.margin)}
          sub="Profit ÷ revenue"
          icon={Percent}
        />
      </section>

      {topProduct && topProduct.profit > 0 && (
        <Card className="border-accent/30 bg-accent-soft/30">
          <div className="flex items-center gap-3 px-5 py-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Crown className="size-5" />
            </div>
            <p className="text-sm">
              <span className="font-semibold">{topProduct.name}</span> is your
              top earner this period —{" "}
              <span className="font-semibold text-accent">
                {formatBirr(topProduct.profit)}
              </span>{" "}
              profit at {formatPercent(topProduct.margin)} margin.
            </p>
          </div>
        </Card>
      )}

      {/* Profit by product */}
      <Card>
        <CardHeader
          title="Profit by product"
          description={rangeLabel}
        />
        {rows.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No sales in this period"
            description="Record some sales, or widen the period above, to see which products earn the most."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Product</TH>
                <TH className="text-right">Units sold</TH>
                <TH className="text-right">Revenue</TH>
                <TH className="text-right">COGS</TH>
                <TH className="text-right">Profit</TH>
                <TH className="text-right">Margin</TH>
                <TH className="hidden w-40 lg:table-cell">Profit share</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((r) => (
                <TR key={r.productId}>
                  <TD className="font-medium">{r.name}</TD>
                  <TD className="tabular text-right">
                    {formatQty(r.unitsSold)} {r.unit}
                  </TD>
                  <TD className="tabular text-right">{formatBirr(r.revenue)}</TD>
                  <TD className="tabular text-right text-muted">
                    {formatBirr(r.cogs)}
                  </TD>
                  <TD
                    className={cn(
                      "tabular text-right font-medium",
                      r.profit < 0 && "text-negative",
                    )}
                  >
                    {formatBirr(r.profit)}
                  </TD>
                  <TD className="text-right">
                    <Badge
                      tone={
                        r.margin <= 0
                          ? "negative"
                          : r.margin < 20
                            ? "warning"
                            : "positive"
                      }
                    >
                      {formatPercent(r.margin)}
                    </Badge>
                  </TD>
                  <TD className="hidden lg:table-cell">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          r.profit >= 0 ? "bg-positive" : "bg-negative",
                        )}
                        style={{
                          width: `${Math.max(2, (Math.abs(r.profit) / maxProfit) * 100)}%`,
                        }}
                      />
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
            <tfoot>
              <TR className="border-t-2 border-border-strong bg-surface-2/40 hover:bg-surface-2/40">
                <TD className="font-semibold">Total</TD>
                <TD className="tabular text-right font-semibold">
                  {formatQty(totals.unitsSold)}
                </TD>
                <TD className="tabular text-right font-semibold">
                  {formatBirr(totals.revenue)}
                </TD>
                <TD className="tabular text-right font-semibold text-muted">
                  {formatBirr(totals.cogs)}
                </TD>
                <TD className="tabular text-right font-semibold">
                  {formatBirr(totals.profit)}
                </TD>
                <TD className="text-right font-semibold">
                  {formatPercent(totals.margin)}
                </TD>
                <TD className="hidden lg:table-cell" />
              </TR>
            </tfoot>
          </Table>
        )}
      </Card>
    </div>
  );
}
