import { desc } from "drizzle-orm";
import { Plus, ShoppingCart } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { purchases } from "@/lib/db/schema";
import { formatBirr, formatDate } from "@/lib/format";

export const metadata = { title: "Purchases" };

export default async function PurchasesPage() {
  const rows = await db.query.purchases.findMany({
    orderBy: [desc(purchases.purchasedAt), desc(purchases.createdAt)],
    with: { supplier: true, items: { with: { material: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchases"
        description="Raw materials you bought. Recording a purchase adds stock and updates each material's cost."
        action={
          <ButtonLink href="/purchases/new">
            <Plus className="size-4" />
            New purchase
          </ButtonLink>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No purchases yet"
            description="Record what you buy so your material stock and costs stay accurate."
            action={
              <ButtonLink href="/purchases/new" variant="outline">
                <Plus className="size-4" />
                Record purchase
              </ButtonLink>
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Date</TH>
                <TH>Supplier</TH>
                <TH>Items</TH>
                <TH>Ref</TH>
                <TH className="text-right">Total</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((p) => (
                <TR key={p.id}>
                  <TD className="whitespace-nowrap text-muted">
                    {formatDate(p.purchasedAt)}
                  </TD>
                  <TD className="font-medium">{p.supplier?.name || "—"}</TD>
                  <TD className="max-w-xs truncate text-muted">
                    {p.items
                      .map((i) => `${i.material.name}`)
                      .join(", ") || "—"}
                  </TD>
                  <TD className="text-muted">{p.reference || "—"}</TD>
                  <TD className="tabular text-right font-medium">
                    {formatBirr(p.totalCost)}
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
