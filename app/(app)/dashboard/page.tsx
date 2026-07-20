import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  ChevronRight,
  Factory,
  Package,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProfitChart } from "@/components/profit-chart";
import { StatCard } from "@/components/stat-card";
import { PageHeader } from "@/components/ui/page-header";
import { getDashboardData } from "@/lib/queries/dashboard";
import { formatBirr, formatDate, formatQty } from "@/lib/format";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const d = await getDashboardData();
  const netTone = d.month.netProfit >= 0 ? "positive" : "negative";
  const isEmpty =
    d.allTime.salesCount === 0 &&
    d.inventory.productCount === 0 &&
    d.inventory.materialCount === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your business at a glance — this month's money and what needs attention."
        action={
          <ButtonLink href="/sales/new">
            <Receipt className="size-4" />
            Record sale
          </ButtonLink>
        }
      />

      {isEmpty && <GetStarted />}

      {/* This month KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Revenue (this month)"
          value={formatBirr(d.month.revenue)}
          sub={`All time ${formatBirr(d.allTime.revenue)}`}
          icon={TrendingUp}
          tone="accent"
        />
        <StatCard
          label="Gross profit"
          value={formatBirr(d.month.grossProfit)}
          sub={`COGS ${formatBirr(d.month.cogs)}`}
          icon={ArrowUpRight}
          tone="positive"
        />
        <StatCard
          label="Expenses (this month)"
          value={formatBirr(d.month.expenses)}
          sub={`All time ${formatBirr(d.allTime.expenses)}`}
          icon={Wallet}
          tone="default"
        />
        <StatCard
          label="Net profit (this month)"
          value={formatBirr(d.month.netProfit)}
          sub="Gross profit − expenses"
          icon={d.month.netProfit >= 0 ? ArrowUpRight : ArrowDownRight}
          tone={netTone}
          valueClassName={
            d.month.netProfit >= 0 ? "text-positive" : "text-negative"
          }
        />
      </section>

      {/* Chart + side column */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue & profit"
            description="Last 6 months"
          />
          <CardBody>
            <ProfitChart data={d.trend} />
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Inventory value" />
            <CardBody className="space-y-3">
              <p className="text-2xl font-semibold tabular">
                {formatBirr(d.inventory.value)}
              </p>
              <div className="space-y-2 text-sm">
                <ValueRow
                  icon={Package}
                  label={`Raw materials (${d.inventory.materialCount})`}
                  value={formatBirr(d.inventory.materialValue)}
                />
                <ValueRow
                  icon={Boxes}
                  label={`Finished goods (${d.inventory.productCount})`}
                  value={formatBirr(d.inventory.productValue)}
                />
              </div>
            </CardBody>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Low stock"
              action={
                <HeaderLink href="/materials" />
              }
            />
            {d.lowStock.length === 0 ? (
              <CardBody>
                <p className="text-sm text-muted">
                  Nothing low right now. Set reorder levels on materials to get
                  alerts here.
                </p>
              </CardBody>
            ) : (
              <ul className="divide-y divide-border">
                {d.lowStock.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm transition-colors hover:bg-surface-2"
                  >
                    <span className="truncate">{m.name}</span>
                    <Badge tone="warning">
                      {formatQty(m.stockQty)} {m.unit} left
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </section>

      {/* Recent activity */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden">
          <CardHeader
            title="Recent sales"
            action={<HeaderLink href="/sales" />}
          />
          {d.recentSales.length === 0 ? (
            <EmptyState icon={Receipt} title="No sales yet" />
          ) : (
            <ul className="divide-y divide-border">
              {d.recentSales.map((s) => (
                <li
                  key={s.id}
                  className="px-5 py-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {s.customerName || "Walk-in customer"}
                    </span>
                    <span className="tabular text-sm font-medium">
                      {formatBirr(s.totalRevenue)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted">
                    <span>{formatDate(s.soldAt)}</span>
                    <Badge tone={s.profit >= 0 ? "positive" : "negative"}>
                      {s.profit >= 0 ? "+" : ""}
                      {formatBirr(s.profit)} profit
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Recent production"
            action={<HeaderLink href="/production" />}
          />
          {d.recentProduction.length === 0 ? (
            <EmptyState icon={Factory} title="No production yet" />
          ) : (
            <ul className="divide-y divide-border">
              {d.recentProduction.map((p) => (
                <li
                  key={p.id}
                  className="px-5 py-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {p.product.name}
                    </span>
                    <span className="tabular text-sm">
                      {formatQty(p.qtyProduced)} {p.product.unit}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted">
                    <span>{formatDate(p.producedAt)}</span>
                    <span className="tabular">
                      {formatBirr(p.unitCost)}/unit cost
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Recent purchases"
            action={<HeaderLink href="/purchases" />}
          />
          {d.recentPurchases.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No purchases yet" />
          ) : (
            <ul className="divide-y divide-border">
              {d.recentPurchases.map((p) => (
                <li
                  key={p.id}
                  className="px-5 py-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {p.supplier?.name || "Supplier"}
                    </span>
                    <span className="tabular text-sm font-medium">
                      {formatBirr(p.totalCost)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted">
                    <span>{formatDate(p.purchasedAt)}</span>
                    <span>{p.items.length} item(s)</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}

function ValueRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Package;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-muted">
        <Icon className="size-4" />
        {label}
      </span>
      <span className="tabular font-medium">{value}</span>
    </div>
  );
}

function HeaderLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="focus-ring group inline-flex items-center gap-0.5 rounded text-xs font-medium text-accent hover:text-accent"
    >
      View all
      <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function GetStarted() {
  const steps = [
    { icon: Package, label: "Add raw materials", href: "/materials" },
    { icon: Boxes, label: "Create products + recipes", href: "/products" },
    { icon: ShoppingCart, label: "Record a purchase", href: "/purchases" },
    { icon: Factory, label: "Run production", href: "/production" },
    { icon: Receipt, label: "Make a sale", href: "/sales" },
  ];
  return (
    <Card className="border-accent/30 bg-accent-soft/40">
      <CardBody>
        <h2 className="text-sm font-semibold">Welcome! Let&apos;s set things up</h2>
        <p className="mt-1 text-sm text-muted">
          Follow these steps in order and your profit will track itself.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, i) => (
            <Link
              key={s.href}
              href={s.href}
              className="focus-ring flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2.5 text-sm font-medium transition-colors hover:border-accent/40 hover:bg-surface"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                {i + 1}
              </span>
              <s.icon className="size-4 shrink-0 text-muted" />
              <span className="truncate">{s.label}</span>
            </Link>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
