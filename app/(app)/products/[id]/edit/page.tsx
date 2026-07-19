import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { updateProduct } from "@/app/actions/products";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { materials, products } from "@/lib/db/schema";

import { ProductForm } from "../../product-form";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, materialOptions] = await Promise.all([
    db.query.products.findFirst({
      where: eq(products.id, id),
      with: { recipeItems: true },
    }),
    db
      .select({
        id: materials.id,
        name: materials.name,
        unit: materials.unit,
        avgCost: materials.avgCost,
      })
      .from(materials)
      .orderBy(asc(materials.name)),
  ]);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Edit product"
        description="Stock and unit cost are set automatically by production and sales."
      />
      <Card>
        <CardBody>
          <ProductForm
            action={updateProduct}
            materials={materialOptions}
            product={{
              id: product.id,
              name: product.name,
              sku: product.sku,
              unit: product.unit,
              sellingPrice: product.sellingPrice,
              notes: product.notes,
              recipe: product.recipeItems.map((r) => ({
                materialId: r.materialId,
                qtyPerUnit: r.qtyPerUnit,
              })),
            }}
            submitLabel="Save changes"
          />
        </CardBody>
      </Card>
    </div>
  );
}
