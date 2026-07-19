"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyFormState, type FormState } from "@/lib/actions/types";
import type { Supplier } from "@/lib/db/schema";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function SupplierForm({
  action,
  supplier,
  submitLabel,
}: {
  action: Action;
  supplier?: Supplier;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, emptyFormState);

  return (
    <form action={formAction} className="space-y-4">
      {supplier && <input type="hidden" name="id" value={supplier.id} />}
      <FormMessage error={state.error} />

      <Field label="Name" htmlFor="name" error={state.fieldErrors?.name}>
        <Input
          id="name"
          name="name"
          defaultValue={supplier?.name}
          placeholder="e.g. Addis Leather Supply"
          autoFocus
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone" htmlFor="phone">
          <Input
            id="phone"
            name="phone"
            defaultValue={supplier?.phone ?? ""}
            placeholder="+251…"
          />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={supplier?.email ?? ""}
          />
        </Field>
      </div>

      <Field label="Address" htmlFor="address">
        <Input
          id="address"
          name="address"
          defaultValue={supplier?.address ?? ""}
        />
      </Field>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" defaultValue={supplier?.notes ?? ""} />
      </Field>

      <div className="flex items-center gap-3 pt-1">
        <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
        <Button type="button" variant="ghost" onClick={() => history.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
