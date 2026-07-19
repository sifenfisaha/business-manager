import { createMaterial } from "@/app/actions/materials";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

import { MaterialForm } from "../material-form";

export const metadata = { title: "New material" };

export default function NewMaterialPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="New material" />
      <Card>
        <CardBody>
          <MaterialForm action={createMaterial} submitLabel="Create material" />
        </CardBody>
      </Card>
    </div>
  );
}
