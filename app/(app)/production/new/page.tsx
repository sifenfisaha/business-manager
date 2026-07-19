import { asc } from "drizzle-orm";

import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";

import { ProductionForm, type ProductionProduct } from "../production-form";

export const metadata = { title: "New production" };

export default async function NewProductionPage() {
  const rows = await db.query.products.findMany({
    orderBy: [asc(products.name)],
    with: { recipeItems: { with: { material: true } } },
  });

  const options: ProductionProduct[] = rows.map((p) => ({
    id: p.id,
    name: p.name,
    unit: p.unit,
    recipe: p.recipeItems.map((r) => ({
      materialName: r.material.name,
      unit: r.material.unit,
      qtyPerUnit: r.qtyPerUnit,
      avgCost: r.material.avgCost,
      stockQty: r.material.stockQty,
    })),
  }));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="New production run"
        description="Pick a product and how many you're making — the cost is calculated from its recipe."
      />
      <Card>
        <CardBody>
          <ProductionForm products={options} />
        </CardBody>
      </Card>
    </div>
  );
}
