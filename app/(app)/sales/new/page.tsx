import { asc } from "drizzle-orm";

import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";

import { SaleForm } from "../sale-form";

export const metadata = { title: "New sale" };

export default async function NewSalePage() {
  const options = await db
    .select({
      id: products.id,
      name: products.name,
      unit: products.unit,
      sellingPrice: products.sellingPrice,
      stockQty: products.stockQty,
      avgCost: products.avgCost,
    })
    .from(products)
    .orderBy(asc(products.name));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="New sale"
        description="Selling finished products. Profit is calculated from each product's real cost."
      />
      <Card>
        <CardBody>
          <SaleForm products={options} />
        </CardBody>
      </Card>
    </div>
  );
}
