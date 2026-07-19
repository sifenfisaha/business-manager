import { desc } from "drizzle-orm";
import { Factory, Plus } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { productions } from "@/lib/db/schema";
import { formatBirr, formatDate, formatQty } from "@/lib/format";

export const metadata = { title: "Production" };

export default async function ProductionPage() {
  const rows = await db.query.productions.findMany({
    orderBy: [desc(productions.producedAt), desc(productions.createdAt)],
    with: { product: true },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Production"
        description="Turning raw materials into finished products. Each run consumes stock and sets the product's cost."
        action={
          <ButtonLink href="/production/new">
            <Plus className="size-4" />
            New production
          </ButtonLink>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={Factory}
            title="No production yet"
            description="Record a production run to convert materials into finished goods you can sell."
            action={
              <ButtonLink href="/production/new" variant="outline">
                <Plus className="size-4" />
                Record production
              </ButtonLink>
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Product</TH>
                <TH className="text-right">Qty made</TH>
                <TH className="text-right">Material</TH>
                <TH className="text-right">Total cost</TH>
                <TH className="text-right">Cost / unit</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((p) => (
                <TR key={p.id}>
                  <TD className="whitespace-nowrap text-muted">
                    {formatDate(p.producedAt)}
                  </TD>
                  <TD className="font-medium">{p.product.name}</TD>
                  <TD className="tabular text-right">
                    {formatQty(p.qtyProduced)} {p.product.unit}
                  </TD>
                  <TD className="tabular text-right text-muted">
                    {formatBirr(p.materialCost)}
                  </TD>
                  <TD className="tabular text-right font-medium">
                    {formatBirr(p.totalCost)}
                  </TD>
                  <TD className="tabular text-right text-accent">
                    {formatBirr(p.unitCost)}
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
