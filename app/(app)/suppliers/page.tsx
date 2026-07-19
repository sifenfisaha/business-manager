import { desc } from "drizzle-orm";
import { Mail, Phone, Plus, Truck } from "lucide-react";

import { deleteSupplier } from "@/app/actions/suppliers";
import { DeleteButton } from "@/components/delete-button";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { suppliers } from "@/lib/db/schema";

export const metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const rows = await db
    .select()
    .from(suppliers)
    .orderBy(desc(suppliers.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        description="Where you buy your raw materials from."
        action={
          <ButtonLink href="/suppliers/new">
            <Plus className="size-4" />
            New supplier
          </ButtonLink>
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No suppliers yet"
            description="Add the vendors you buy raw materials from so purchases stay organized."
            action={
              <ButtonLink href="/suppliers/new" variant="outline">
                <Plus className="size-4" />
                Add supplier
              </ButtonLink>
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Name</TH>
                <TH>Contact</TH>
                <TH>Address</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((s) => (
                <TR key={s.id}>
                  <TD className="font-medium">{s.name}</TD>
                  <TD>
                    <div className="flex flex-col gap-0.5 text-muted">
                      {s.phone && (
                        <span className="flex items-center gap-1.5">
                          <Phone className="size-3.5" />
                          {s.phone}
                        </span>
                      )}
                      {s.email && (
                        <span className="flex items-center gap-1.5">
                          <Mail className="size-3.5" />
                          {s.email}
                        </span>
                      )}
                      {!s.phone && !s.email && "—"}
                    </div>
                  </TD>
                  <TD className="text-muted">{s.address || "—"}</TD>
                  <TD>
                    <div className="flex items-center justify-end gap-1">
                      <ButtonLink
                        href={`/suppliers/${s.id}/edit`}
                        variant="ghost"
                        size="sm"
                      >
                        Edit
                      </ButtonLink>
                      <DeleteButton
                        action={deleteSupplier}
                        id={s.id}
                        srLabel="Delete supplier"
                      />
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
