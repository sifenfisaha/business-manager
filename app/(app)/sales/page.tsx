import { desc } from "drizzle-orm";
import { Plus, Receipt } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { sales } from "@/lib/db/schema";
import { formatBirr, formatDate } from "@/lib/format";

export const metadata = { title: "Sales" };

export default async function SalesPage() {
  const rows = await db.query.sales.findMany({
    orderBy: [desc(sales.soldAt), desc(sales.createdAt)],
    with: { items: { with: { product: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales"
        description="What you sold and the profit you made on each sale."
        action={
          <ButtonLink href="/sales/new">
            <Plus className="size-4" />
            New sale
          </ButtonLink>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No sales yet"
            description="Record a sale to see your revenue, cost and profit tracked automatically."
            action={
              <ButtonLink href="/sales/new" variant="outline">
                <Plus className="size-4" />
                Record sale
              </ButtonLink>
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Customer</TH>
                <TH>Items</TH>
                <TH className="text-right">Revenue</TH>
                <TH className="text-right">Cost</TH>
                <TH className="text-right">Profit</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((s) => (
                <TR key={s.id}>
                  <TD className="whitespace-nowrap text-muted">
                    {formatDate(s.soldAt)}
                  </TD>
                  <TD className="font-medium">
                    {s.customerName || "Walk-in customer"}
                  </TD>
                  <TD className="max-w-xs truncate text-muted">
                    {s.items
                      .map((i) => `${i.product.name} ×${i.qty}`)
                      .join(", ")}
                  </TD>
                  <TD className="tabular text-right">
                    {formatBirr(s.totalRevenue)}
                  </TD>
                  <TD className="tabular text-right text-muted">
                    {formatBirr(s.totalCogs)}
                  </TD>
                  <TD className="text-right">
                    <Badge tone={s.profit >= 0 ? "positive" : "negative"}>
                      {formatBirr(s.profit)}
                    </Badge>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
