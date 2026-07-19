"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { UNITS } from "@/lib/constants";
import { emptyFormState, type FormState } from "@/lib/actions/types";
import type { Material } from "@/lib/db/schema";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function MaterialForm({
  action,
  material,
  submitLabel,
}: {
  action: Action;
  material?: Material;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, emptyFormState);
  const isEdit = Boolean(material);

  return (
    <form action={formAction} className="space-y-4">
      {material && <input type="hidden" name="id" value={material.id} />}
      <FormMessage error={state.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" error={state.fieldErrors?.name}>
          <Input
            id="name"
            name="name"
            defaultValue={material?.name}
            placeholder="e.g. Vegetable-tanned leather"
            autoFocus
          />
        </Field>
        <Field label="SKU / code" htmlFor="sku">
          <Input id="sku" name="sku" defaultValue={material?.sku ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Unit"
          htmlFor="unit"
          error={state.fieldErrors?.unit}
          hint="How you measure this material."
        >
          <Select id="unit" name="unit" defaultValue={material?.unit ?? "pcs"}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Low-stock alert at"
          htmlFor="reorderLevel"
          hint="You'll be warned when stock falls to this level. 0 = off."
        >
          <Input
            id="reorderLevel"
            name="reorderLevel"
            type="number"
            step="0.001"
            min="0"
            defaultValue={material?.reorderLevel ?? 0}
          />
        </Field>
      </div>

      {!isEdit && (
        <div className="rounded-md border border-border bg-surface-2/50 p-4">
          <p className="text-sm font-medium">Opening stock (optional)</p>
          <p className="mb-3 mt-0.5 text-xs text-muted">
            If you already have some in hand, enter it here. Otherwise leave 0 and
            add it through a purchase.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Quantity on hand" htmlFor="openingQty">
              <Input
                id="openingQty"
                name="openingQty"
                type="number"
                step="0.001"
                min="0"
                defaultValue={0}
              />
            </Field>
            <Field label="Cost per unit (Br)" htmlFor="openingCost">
              <Input
                id="openingCost"
                name="openingCost"
                type="number"
                step="0.0001"
                min="0"
                defaultValue={0}
              />
            </Field>
          </div>
        </div>
      )}

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" defaultValue={material?.notes ?? ""} />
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
