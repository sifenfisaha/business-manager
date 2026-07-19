import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { updateMaterial } from "@/app/actions/materials";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { materials } from "@/lib/db/schema";

import { MaterialForm } from "../../material-form";

export const metadata = { title: "Edit material" };

export default async function EditMaterialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const material = await db.query.materials.findFirst({
    where: eq(materials.id, id),
  });
  if (!material) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Edit material"
        description="Stock and average cost are managed automatically by purchases and production."
      />
      <Card>
        <CardBody>
          <MaterialForm
            action={updateMaterial}
            material={material}
            submitLabel="Save changes"
          />
        </CardBody>
      </Card>
    </div>
  );
}
