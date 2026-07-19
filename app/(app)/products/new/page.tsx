import { asc } from "drizzle-orm";

import { createProduct } from "@/app/actions/products";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { materials } from "@/lib/db/schema";

import { ProductForm } from "../product-form";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const materialOptions = await db
    .select({
      id: materials.id,
      name: materials.name,
      unit: materials.unit,
      avgCost: materials.avgCost,
    })
    .from(materials)
    .orderBy(asc(materials.name));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="New product" />
      <Card>
        <CardBody>
          <ProductForm
            action={createProduct}
            materials={materialOptions}
            submitLabel="Create product"
          />
        </CardBody>
      </Card>
    </div>
  );
}
