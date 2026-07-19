import { asc } from "drizzle-orm";
import { Package, Plus } from "lucide-react";

import { deleteMaterial } from "@/app/actions/materials";
import { DeleteButton } from "@/components/delete-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { materials } from "@/lib/db/schema";
import { formatBirr, formatQty } from "@/lib/format";

export const metadata = { title: "Raw materials" };

export default async function MaterialsPage() {
  const rows = await db.select().from(materials).orderBy(asc(materials.name));
  const totalValue = rows.reduce((sum, m) => sum + m.stockQty * m.avgCost, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Raw materials"
        description="Everything you buy to make your products. Stock and cost update automatically."
        action={
          <ButtonLink href="/materials/new">
            <Plus className="size-4" />
            New material
          </ButtonLink>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No materials yet"
            description="Add the raw materials you buy — leather, fabric, buckles, thread — then record purchases to build up stock."
            action={
              <ButtonLink href="/materials/new" variant="outline">
                <Plus className="size-4" />
                Add material
              </ButtonLink>
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Material</TH>
                  <TH className="text-right">In stock</TH>
                  <TH className="text-right">Avg cost</TH>
                  <TH className="text-right">Stock value</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <tbody>
                {rows.map((m) => {
                  const low =
                    m.reorderLevel > 0 && m.stockQty <= m.reorderLevel;
                  return (
                    <TR key={m.id}>
                      <TD>
                        <div className="font-medium">{m.name}</div>
                        <div className="text-xs text-muted">
                          {m.sku ? `${m.sku} · ` : ""}
                          {m.unit}
                        </div>
                      </TD>
                      <TD className="text-right">
                        <div className="tabular">
                          {formatQty(m.stockQty)} {m.unit}
                        </div>
                        {low && (
                          <div className="mt-1 flex justify-end">
                            <Badge tone="warning">Low stock</Badge>
                          </div>
                        )}
                      </TD>
                      <TD className="tabular text-right text-muted">
                        {formatBirr(m.avgCost)}
                      </TD>
                      <TD className="tabular text-right font-medium">
                        {formatBirr(m.stockQty * m.avgCost)}
                      </TD>
                      <TD>
                        <div className="flex items-center justify-end gap-1">
                          <ButtonLink
                            href={`/materials/${m.id}/edit`}
                            variant="ghost"
                            size="sm"
                          >
                            Edit
                          </ButtonLink>
                          <DeleteButton
                            action={deleteMaterial}
                            id={m.id}
                            srLabel="Delete material"
                          />
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </tbody>
            </Table>
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
              <span className="text-muted">{rows.length} material(s)</span>
              <span className="tabular font-medium">
                Total stock value {formatBirr(totalValue)}
              </span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
