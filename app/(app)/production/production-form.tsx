"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

import { createProduction } from "@/app/actions/production";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyFormState } from "@/lib/actions/types";
import { formatBirr, formatQty, toDateInputValue } from "@/lib/format";

export type ProductionProduct = {
  id: string;
  name: string;
  unit: string;
  recipe: {
    materialName: string;
    unit: string;
    qtyPerUnit: number;
    avgCost: number;
    stockQty: number;
  }[];
};

export function ProductionForm({
  products,
}: {
  products: ProductionProduct[];
}) {
  const [state, formAction] = useActionState(createProduction, emptyFormState);
  const withRecipe = products.filter((p) => p.recipe.length > 0);

  const [productId, setProductId] = useState(withRecipe[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const [labor, setLabor] = useState("0");
  const [overhead, setOverhead] = useState("0");

  const product = useMemo(
    () => withRecipe.find((p) => p.id === productId),
    [withRecipe, productId],
  );
  const qtyNum = Number(qty) || 0;

  const lines =
    product?.recipe.map((r) => {
      const needed = r.qtyPerUnit * qtyNum;
      return {
        ...r,
        needed,
        lineCost: needed * r.avgCost,
        short: needed > r.stockQty,
      };
    }) ?? [];

  const materialCost = lines.reduce((s, l) => s + l.lineCost, 0);
  const totalCost = materialCost + (Number(labor) || 0) + (Number(overhead) || 0);
  const unitCost = qtyNum > 0 ? totalCost / qtyNum : 0;
  const anyShort = lines.some((l) => l.short);

  if (withRecipe.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border-strong p-6 text-center text-sm text-muted">
        You need a product with a recipe first.{" "}
        <Link href="/products/new" className="text-accent hover:underline">
          Create a product
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <FormMessage error={state.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product" htmlFor="productId" error={state.fieldErrors?.productId}>
          <Select
            id="productId"
            name="productId"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
          >
            {withRecipe.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label={`Quantity to produce${product ? ` (${product.unit})` : ""}`}
          htmlFor="qtyProduced"
          error={state.fieldErrors?.qtyProduced}
        >
          <Input
            id="qtyProduced"
            name="qtyProduced"
            type="number"
            step="0.001"
            min="0"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </Field>
      </div>

      {/* Consumption preview */}
      {product && (
        <div className="overflow-hidden rounded-md border border-border">
          <div className="border-b border-border bg-surface-2/60 px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted">
            Materials this run will use
          </div>
          <ul className="divide-y divide-border">
            {lines.map((l, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-2 px-4 py-2 text-sm"
              >
                <span className="min-w-0 truncate">{l.materialName}</span>
                <div className="flex items-center gap-3">
                  <span className="tabular text-muted">
                    {formatQty(l.needed)} {l.unit}
                  </span>
                  {l.short ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-negative">
                      <AlertTriangle className="size-3.5" />
                      only {formatQty(l.stockQty)} in stock
                    </span>
                  ) : (
                    <span className="tabular w-24 text-right font-medium">
                      {formatBirr(l.lineCost)}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Labor cost (Br)"
          htmlFor="laborCost"
          hint="Optional — wages for this batch."
        >
          <Input
            id="laborCost"
            name="laborCost"
            type="number"
            step="0.01"
            min="0"
            value={labor}
            onChange={(e) => setLabor(e.target.value)}
          />
        </Field>
        <Field
          label="Overhead cost (Br)"
          htmlFor="overheadCost"
          hint="Optional — power, packaging, etc."
        >
          <Input
            id="overheadCost"
            name="overheadCost"
            type="number"
            step="0.01"
            min="0"
            value={overhead}
            onChange={(e) => setOverhead(e.target.value)}
          />
        </Field>
      </div>

      <Field label="Date" htmlFor="producedAt">
        <Input
          id="producedAt"
          name="producedAt"
          type="date"
          defaultValue={toDateInputValue()}
          className="sm:max-w-xs"
        />
      </Field>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" />
      </Field>

      {/* Cost summary */}
      <div className="grid grid-cols-3 gap-3 rounded-md border border-border bg-surface-2/40 p-4 text-center">
        <div>
          <p className="text-xs text-muted">Material cost</p>
          <p className="tabular mt-0.5 font-semibold">
            {formatBirr(materialCost)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted">Total batch cost</p>
          <p className="tabular mt-0.5 font-semibold">{formatBirr(totalCost)}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Cost per unit</p>
          <p className="tabular mt-0.5 font-semibold text-accent">
            {formatBirr(unitCost)}
          </p>
        </div>
      </div>

      {anyShort && (
        <FormMessage error="Not enough stock for some materials. Record a purchase first, or reduce the quantity." />
      )}

      <div className="flex items-center gap-3">
        <SubmitButton pendingText="Recording…">Record production</SubmitButton>
        <Button type="button" variant="ghost" onClick={() => history.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
