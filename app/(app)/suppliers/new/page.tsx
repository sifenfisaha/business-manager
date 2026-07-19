import { createSupplier } from "@/app/actions/suppliers";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

import { SupplierForm } from "../supplier-form";

export const metadata = { title: "New supplier" };

export default function NewSupplierPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="New supplier" />
      <Card>
        <CardBody>
          <SupplierForm action={createSupplier} submitLabel="Create supplier" />
        </CardBody>
      </Card>
    </div>
  );
}
