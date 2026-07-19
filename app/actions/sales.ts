"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { products, saleItems, sales } from "@/lib/db/schema";
import { round2, round3 } from "@/lib/money";
import { formatQty } from "@/lib/format";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const itemsSchema = z
  .array(
    z.object({
      productId: z.string().uuid(),
      qty: z.coerce.number().positive(),
      unitPrice: z.coerce.number().min(0),
    }),
  )
  .min(1);

const schema = z.object({
  customerName: z.string().trim().optional(),
  soldAt: z.coerce.date(),
  notes: z.string().trim().optional(),
});

class BusinessError extends Error {}

export async function createSale(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const parsed = schema.safeParse({
    customerName: formData.get("customerName") || undefined,
    soldAt: formData.get("soldAt"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  let items: z.infer<typeof itemsSchema>;
  try {
    items = itemsSchema.parse(JSON.parse(String(formData.get("items") ?? "[]")));
  } catch {
    return { error: "Add at least one product with a quantity and price." };
  }

  try {
    await db.transaction(async (tx) => {
      const [sale] = await tx
        .insert(sales)
        .values({
          customerName: parsed.data.customerName ?? null,
          soldAt: parsed.data.soldAt,
          notes: parsed.data.notes ?? null,
          totalRevenue: 0,
          totalCogs: 0,
          profit: 0,
          createdBy: user.id,
        })
        .returning({ id: sales.id });

      let totalRevenue = 0;
      let totalCogs = 0;

      for (const item of items) {
        const qty = round3(item.qty);
        const product = await tx.query.products.findFirst({
          where: eq(products.id, item.productId),
        });
        if (!product) throw new BusinessError("Product not found.");
        if (product.stockQty < qty) {
          throw new BusinessError(
            `Not enough ${product.name}: trying to sell ${formatQty(qty)}, only ${formatQty(product.stockQty)} in stock. Record a production run first.`,
          );
        }

        const unitPrice = round2(item.unitPrice);
        const lineRevenue = round2(qty * unitPrice);
        const unitCost = product.avgCost;
        const lineCogs = round2(qty * unitCost);
        totalRevenue += lineRevenue;
        totalCogs += lineCogs;

        await tx.insert(saleItems).values({
          saleId: sale.id,
          productId: product.id,
          qty,
          unitPrice,
          lineRevenue,
          unitCost,
          lineCogs,
        });

        await tx
          .update(products)
          .set({ stockQty: round3(product.stockQty - qty) })
          .where(eq(products.id, product.id));
      }

      totalRevenue = round2(totalRevenue);
      totalCogs = round2(totalCogs);
      await tx
        .update(sales)
        .set({
          totalRevenue,
          totalCogs,
          profit: round2(totalRevenue - totalCogs),
        })
        .where(eq(sales.id, sale.id));
    });
  } catch (err) {
    if (err instanceof BusinessError) return { error: err.message };
    throw err;
  }

  revalidatePath("/sales");
  revalidatePath("/products");
  revalidatePath("/dashboard");
  redirect("/sales");
}
