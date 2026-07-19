"use client";

import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

import { createSale } from "@/app/actions/sales";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyFormState } from "@/lib/actions/types";
import { formatBirr, formatQty, toDateInputValue } from "@/lib/format";

type ProductOption = {
  id: string;
  name: string;
  unit: string;
  sellingPrice: number;
  stockQty: number;
  avgCost: number;
};
type Row = { key: string; productId: string; qty: string; unitPrice: string };

let counter = 0;
const newKey = () => `s${counter++}`;

export function SaleForm({ products }: { products: ProductOption[] }) {
  const [state, formAction] = useActionState(createSale, emptyFormState);
  const [rows, setRows] = useState<Row[]>([
    { key: newKey(), productId: "", qty: "", unitPrice: "" },
  ]);

  const byId = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const computed = rows.map((r) => {
    const p = byId.get(r.productId);
    const qty = Number(r.qty) || 0;
    const price = Number(r.unitPrice) || 0;
    const revenue = qty * price;
    const cogs = p ? qty * p.avgCost : 0;
    const short = p ? qty > p.stockQty : false;
    return { row: r, product: p, qty, revenue, cogs, profit: revenue - cogs, short };
  });

  const validRows = computed.filter(
    (c) => c.product && c.qty > 0 && Number(c.row.unitPrice) >= 0,
  );
  const itemsJson = JSON.stringify(
    validRows.map((c) => ({
      productId: c.product!.id,
      qty: c.qty,
      unitPrice: Number(c.row.unitPrice),
    })),
  );
  const totalRevenue = validRows.reduce((s, c) => s + c.revenue, 0);
  const totalCogs = validRows.reduce((s, c) => s + c.cogs, 0);
  const totalProfit = totalRevenue - totalCogs;

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  if (products.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border-strong p-6 text-center text-sm text-muted">
        You need finished products in stock first. Create a product and run
        production.{" "}
        <Link href="/products/new" className="text-accent hover:underline">
          Create a product
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="items" value={itemsJson} />
      <FormMessage error={state.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer (optional)" htmlFor="customerName">
          <Input id="customerName" name="customerName" placeholder="Walk-in" />
        </Field>
        <Field label="Date" htmlFor="soldAt">
          <Input
            id="soldAt"
            name="soldAt"
            type="date"
            defaultValue={toDateInputValue()}
          />
        </Field>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Items sold</h3>
        {computed.map((c) => {
          const p = c.product;
          return (
            <div
              key={c.row.key}
              className="grid grid-cols-2 items-center gap-2 rounded-md border border-border bg-surface-2/40 p-2 sm:grid-cols-[1fr_7rem_8rem_6rem_2.25rem]"
            >
              <div className="col-span-2 sm:col-span-1">
                <Select
                  aria-label="Product"
                  value={c.row.productId}
                  onChange={(e) => {
                    const sel = byId.get(e.target.value);
                    updateRow(c.row.key, {
                      productId: e.target.value,
                      unitPrice:
                        c.row.unitPrice || String(sel?.sellingPrice ?? ""),
                    });
                  }}
                >
                  <option value="">Select product…</option>
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name} · {formatQty(prod.stockQty)} {prod.unit} in
                      stock
                    </option>
                  ))}
                </Select>
                {c.short && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-negative">
                    <AlertTriangle className="size-3.5" />
                    Only {formatQty(p!.stockQty)} {p!.unit} available
                  </p>
                )}
              </div>
              <Input
                aria-label="Quantity"
                className="text-right"
                type="number"
                step="0.001"
                min="0"
                placeholder={p ? p.unit : "Qty"}
                value={c.row.qty}
                onChange={(e) => updateRow(c.row.key, { qty: e.target.value })}
              />
              <Input
                aria-label="Unit price"
                className="text-right"
                type="number"
                step="0.01"
                min="0"
                placeholder="Price"
                value={c.row.unitPrice}
                onChange={(e) =>
                  updateRow(c.row.key, { unitPrice: e.target.value })
                }
              />
              <div className="tabular text-right text-sm font-medium">
                {c.revenue > 0 ? formatBirr(c.revenue) : "—"}
              </div>
              <button
                type="button"
                onClick={() =>
                  setRows((rs) =>
                    rs.length > 1 ? rs.filter((r) => r.key !== c.row.key) : rs,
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

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setRows((rs) => [
              ...rs,
              { key: newKey(), productId: "", qty: "", unitPrice: "" },
            ])
          }
        >
          <Plus className="size-4" />
          Add item
        </Button>
      </div>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" />
      </Field>

      <div className="grid grid-cols-3 gap-3 rounded-md border border-border bg-surface-2/40 p-4 text-center">
        <div>
          <p className="text-xs text-muted">Revenue</p>
          <p className="tabular mt-0.5 font-semibold">
            {formatBirr(totalRevenue)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted">Cost (COGS)</p>
          <p className="tabular mt-0.5 font-semibold">{formatBirr(totalCogs)}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Profit</p>
          <p
            className={`tabular mt-0.5 font-semibold ${
              totalProfit >= 0 ? "text-positive" : "text-negative"
            }`}
          >
            {formatBirr(totalProfit)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton pendingText="Saving…">Record sale</SubmitButton>
        <Button type="button" variant="ghost" onClick={() => history.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
