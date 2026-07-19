import { asc } from "drizzle-orm";

import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { materials, suppliers } from "@/lib/db/schema";

import { PurchaseForm } from "../purchase-form";

export const metadata = { title: "New purchase" };

export default async function NewPurchasePage() {
  const [materialOptions, supplierOptions] = await Promise.all([
    db
      .select({
        id: materials.id,
        name: materials.name,
        unit: materials.unit,
        avgCost: materials.avgCost,
      })
      .from(materials)
      .orderBy(asc(materials.name)),
    db
      .select({ id: suppliers.id, name: suppliers.name })
      .from(suppliers)
      .orderBy(asc(suppliers.name)),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="New purchase"
        description="Buying raw materials from a supplier."
      />
      <Card>
        <CardBody>
          <PurchaseForm
            materials={materialOptions}
            suppliers={supplierOptions}
          />
        </CardBody>
      </Card>
    </div>
  );
}
