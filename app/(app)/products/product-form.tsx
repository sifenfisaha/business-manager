"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { UNITS } from "@/lib/constants";
import { emptyFormState, type FormState } from "@/lib/actions/types";
import { formatBirr } from "@/lib/format";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

type MaterialOption = {
  id: string;
  name: string;
  unit: string;
  avgCost: number;
};

type ProductDefaults = {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  sellingPrice: number;
  notes: string | null;
  recipe: { materialId: string; qtyPerUnit: number }[];
};

type Row = { key: string; materialId: string; qtyPerUnit: string };

let counter = 0;
const newKey = () => `r${counter++}`;

export function ProductForm({
  action,
  materials,
  product,
  submitLabel,
}: {
  action: Action;
  materials: MaterialOption[];
  product?: ProductDefaults;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, emptyFormState);
  const [rows, setRows] = useState<Row[]>(
    product?.recipe.length
      ? product.recipe.map((r) => ({
          key: newKey(),
          materialId: r.materialId,
          qtyPerUnit: String(r.qtyPerUnit),
        }))
      : [{ key: newKey(), materialId: "", qtyPerUnit: "" }],
  );

  const matById = useMemo(
    () => new Map(materials.map((m) => [m.id, m])),
    [materials],
  );

  const recipeJson = JSON.stringify(
    rows
      .filter((r) => r.materialId && Number(r.qtyPerUnit) > 0)
      .map((r) => ({
        materialId: r.materialId,
        qtyPerUnit: Number(r.qtyPerUnit),
      })),
  );

  const estimatedCost = rows.reduce((sum, r) => {
    const m = matById.get(r.materialId);
    const q = Number(r.qtyPerUnit);
    return m && q > 0 ? sum + q * m.avgCost : sum;
  }, 0);

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }
  function addRow() {
    setRows((rs) => [...rs, { key: newKey(), materialId: "", qtyPerUnit: "" }]);
  }
  function removeRow(key: string) {
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));
  }

  return (
    <form action={formAction} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="recipe" value={recipeJson} />
      <FormMessage error={state.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name" htmlFor="name" error={state.fieldErrors?.name}>
          <Input
            id="name"
            name="name"
            defaultValue={product?.name}
            placeholder="e.g. Leather tote bag"
            autoFocus
          />
        </Field>
        <Field label="SKU / code" htmlFor="sku">
          <Input id="sku" name="sku" defaultValue={product?.sku ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Unit" htmlFor="unit" error={state.fieldErrors?.unit}>
          <Select id="unit" name="unit" defaultValue={product?.unit ?? "pcs"}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Selling price (Br)"
          htmlFor="sellingPrice"
          hint="Default price — you can change it on each sale."
        >
          <Input
            id="sellingPrice"
            name="sellingPrice"
            type="number"
            step="0.01"
            min="0"
            defaultValue={product?.sellingPrice ?? 0}
          />
        </Field>
      </div>

      {/* Recipe builder */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold">Recipe (materials per unit)</h3>
          <p className="text-xs text-muted">
            What it takes to make <strong>one</strong> unit. Used to auto-cost
            production and pull materials from stock.
          </p>
        </div>

        {materials.length === 0 ? (
          <div className="rounded-md border border-dashed border-border-strong p-4 text-sm text-muted">
            You need materials first.{" "}
            <Link href="/materials/new" className="text-accent hover:underline">
              Add a material
            </Link>
            .
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row) => {
              const m = matById.get(row.materialId);
              const q = Number(row.qtyPerUnit);
              const lineCost = m && q > 0 ? q * m.avgCost : 0;
              return (
                <div
                  key={row.key}
                  className="flex flex-wrap items-end gap-2 rounded-md border border-border bg-surface-2/40 p-2 sm:flex-nowrap"
                >
                  <div className="min-w-0 flex-1">
                    <Select
                      aria-label="Material"
                      value={row.materialId}
                      onChange={(e) =>
                        updateRow(row.key, { materialId: e.target.value })
                      }
                    >
                      <option value="">Select material…</option>
                      {materials.map((mat) => (
                        <option key={mat.id} value={mat.id}>
                          {mat.name} ({mat.unit})
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="w-28">
                    <Input
                      aria-label="Quantity per unit"
                      type="number"
                      step="0.0001"
                      min="0"
                      placeholder={m ? m.unit : "Qty"}
                      value={row.qtyPerUnit}
                      onChange={(e) =>
                        updateRow(row.key, { qtyPerUnit: e.target.value })
                      }
                    />
                  </div>
                  <div className="w-24 shrink-0 pb-2 text-right text-sm tabular text-muted">
                    {lineCost > 0 ? formatBirr(lineCost) : "—"}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    className="focus-ring mb-1 flex size-9 items-center justify-center rounded-md text-muted hover:bg-negative/10 hover:text-negative"
                    aria-label="Remove material"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              );
            })}

            <div className="flex items-center justify-between pt-1">
              <Button type="button" variant="outline" size="sm" onClick={addRow}>
                <Plus className="size-4" />
                Add material
              </Button>
              <p className="text-sm">
                <span className="text-muted">Est. material cost / unit: </span>
                <span className="tabular font-semibold">
                  {formatBirr(estimatedCost)}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" defaultValue={product?.notes ?? ""} />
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
