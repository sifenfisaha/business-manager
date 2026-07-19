import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { updateSupplier } from "@/app/actions/suppliers";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { suppliers } from "@/lib/db/schema";

import { SupplierForm } from "../../supplier-form";

export const metadata = { title: "Edit supplier" };

export default async function EditSupplierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supplier = await db.query.suppliers.findFirst({
    where: eq(suppliers.id, id),
  });
  if (!supplier) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Edit supplier" />
      <Card>
        <CardBody>
          <SupplierForm
            action={updateSupplier}
            supplier={supplier}
            submitLabel="Save changes"
          />
        </CardBody>
      </Card>
    </div>
  );
}
