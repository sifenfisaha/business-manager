"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

import { createPurchase } from "@/app/actions/purchases";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyFormState } from "@/lib/actions/types";
import { formatBirr, toDateInputValue } from "@/lib/format";

type MaterialOption = {
  id: string;
  name: string;
  unit: string;
  avgCost: number;
};
type SupplierOption = { id: string; name: string };
type Row = { key: string; materialId: string; qty: string; unitCost: string };

let counter = 0;
const newKey = () => `p${counter++}`;

export function PurchaseForm({
  materials,
  suppliers,
}: {
  materials: MaterialOption[];
  suppliers: SupplierOption[];
}) {
  const [state, formAction] = useActionState(createPurchase, emptyFormState);
  const [rows, setRows] = useState<Row[]>([
    { key: newKey(), materialId: "", qty: "", unitCost: "" },
  ]);

  const matById = useMemo(
    () => new Map(materials.map((m) => [m.id, m])),
    [materials],
  );

  const validRows = rows.filter(
    (r) => r.materialId && Number(r.qty) > 0 && Number(r.unitCost) >= 0,
  );
  const itemsJson = JSON.stringify(
    validRows.map((r) => ({
      materialId: r.materialId,
      qty: Number(r.qty),
      unitCost: Number(r.unitCost),
    })),
  );
  const total = validRows.reduce(
    (sum, r) => sum + Number(r.qty) * Number(r.unitCost),
    0,
  );

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  if (materials.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border-strong p-6 text-center text-sm text-muted">
        Add a material before recording a purchase.{" "}
        <Link href="/materials/new" className="text-accent hover:underline">
          Add material
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="items" value={itemsJson} />
      <FormMessage error={state.error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Supplier" htmlFor="supplierId">
          <Select id="supplierId" name="supplierId" defaultValue="">
            <option value="">— None —</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date" htmlFor="purchasedAt">
          <Input
            id="purchasedAt"
            name="purchasedAt"
            type="date"
            defaultValue={toDateInputValue()}
          />
        </Field>
        <Field label="Invoice / ref" htmlFor="reference">
          <Input id="reference" name="reference" placeholder="Optional" />
        </Field>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Materials purchased</h3>
        <div className="hidden gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted sm:grid sm:grid-cols-[1fr_7rem_8rem_6rem_2.25rem]">
          <span>Material</span>
          <span className="text-right">Quantity</span>
          <span className="text-right">Unit cost (Br)</span>
          <span className="text-right">Line total</span>
          <span></span>
        </div>

        {rows.map((row) => {
          const m = matById.get(row.materialId);
          const lineTotal = Number(row.qty) * Number(row.unitCost) || 0;
          return (
            <div
              key={row.key}
              className="grid grid-cols-2 items-center gap-2 rounded-md border border-border bg-surface-2/40 p-2 sm:grid-cols-[1fr_7rem_8rem_6rem_2.25rem]"
            >
              <div className="col-span-2 sm:col-span-1">
                <Select
                  aria-label="Material"
                  value={row.materialId}
                  onChange={(e) =>
                    updateRow(row.key, {
                      materialId: e.target.value,
                      unitCost:
                        row.unitCost ||
                        String(matById.get(e.target.value)?.avgCost || ""),
                    })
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
              <Input
                aria-label="Quantity"
                className="text-right"
                type="number"
                step="0.001"
                min="0"
                placeholder={m ? m.unit : "Qty"}
                value={row.qty}
                onChange={(e) => updateRow(row.key, { qty: e.target.value })}
              />
              <Input
                aria-label="Unit cost"
                className="text-right"
                type="number"
                step="0.0001"
                min="0"
                placeholder="0.00"
                value={row.unitCost}
                onChange={(e) =>
                  updateRow(row.key, { unitCost: e.target.value })
                }
              />
              <div className="tabular text-right text-sm font-medium">
                {lineTotal > 0 ? formatBirr(lineTotal) : "—"}
              </div>
              <button
                type="button"
                onClick={() =>
                  setRows((rs) =>
                    rs.length > 1 ? rs.filter((r) => r.key !== row.key) : rs,
                  )
                }
                className="focus-ring flex size-9 items-center justify-center justify-self-end rounded-md text-muted hover:bg-negative/10 hover:text-negative"
                aria-label="Remove row"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          );
        })}

        <div className="flex items-center justify-between pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setRows((rs) => [
                ...rs,
                { key: newKey(), materialId: "", qty: "", unitCost: "" },
              ])
            }
          >
            <Plus className="size-4" />
            Add material
          </Button>
          <div className="text-sm">
            <span className="text-muted">Total: </span>
            <span className="tabular text-base font-semibold">
              {formatBirr(total)}
            </span>
          </div>
        </div>
      </div>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" />
      </Field>

      <div className="flex items-center gap-3">
        <SubmitButton pendingText="Saving…">Save purchase</SubmitButton>
        <Button type="button" variant="ghost" onClick={() => history.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
