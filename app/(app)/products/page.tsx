import { asc } from "drizzle-orm";
import { Boxes, Plus } from "lucide-react";

import { deleteProduct } from "@/app/actions/products";
import { DeleteButton } from "@/components/delete-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { formatBirr, formatPercent, formatQty } from "@/lib/format";

export const metadata = { title: "Products & recipes" };

export default async function ProductsPage() {
  const rows = await db.query.products.findMany({
    orderBy: [asc(products.name)],
    with: { recipeItems: true },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products & recipes"
        description="What you make and sell. Each product's recipe drives its cost and profit."
        action={
          <ButtonLink href="/products/new">
            <Plus className="size-4" />
            New product
          </ButtonLink>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No products yet"
            description="Create a product and define its recipe — the materials and amounts needed to make one unit."
            action={
              <ButtonLink href="/products/new" variant="outline">
                <Plus className="size-4" />
                Add product
              </ButtonLink>
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Product</TH>
                <TH className="text-right">In stock</TH>
                <TH className="text-right">Unit cost</TH>
                <TH className="text-right">Price</TH>
                <TH className="text-right">Margin</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((p) => {
                const margin =
                  p.sellingPrice > 0
                    ? ((p.sellingPrice - p.avgCost) / p.sellingPrice) * 100
                    : 0;
                const hasRecipe = p.recipeItems.length > 0;
                return (
                  <TR key={p.id}>
                    <TD>
                      <div className="font-medium">{p.name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <span>{p.unit}</span>
                        {hasRecipe ? (
                          <Badge tone="neutral">
                            {p.recipeItems.length}-item recipe
                          </Badge>
                        ) : (
                          <Badge tone="warning">No recipe</Badge>
                        )}
                      </div>
                    </TD>
                    <TD className="tabular text-right">
                      {formatQty(p.stockQty)} {p.unit}
                    </TD>
                    <TD className="tabular text-right text-muted">
                      {formatBirr(p.avgCost)}
                    </TD>
                    <TD className="tabular text-right">
                      {formatBirr(p.sellingPrice)}
                    </TD>
                    <TD className="text-right">
                      <Badge
                        tone={
                          margin <= 0
                            ? "negative"
                            : margin < 20
                              ? "warning"
                              : "positive"
                        }
                      >
                        {formatPercent(margin)}
                      </Badge>
                    </TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <ButtonLink
                          href={`/products/${p.id}/edit`}
                          variant="ghost"
                          size="sm"
                        >
                          Edit
                        </ButtonLink>
                        <DeleteButton
                          action={deleteProduct}
                          id={p.id}
                          srLabel="Delete product"
                        />
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
