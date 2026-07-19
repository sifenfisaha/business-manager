"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  materials,
  productionConsumption,
  productions,
  products,
} from "@/lib/db/schema";
import { round2, round3, round4, weightedAverageCost } from "@/lib/money";
import { formatQty } from "@/lib/format";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const schema = z.object({
  productId: z.string().uuid("Choose a product."),
  qtyProduced: z.coerce.number().positive("Quantity must be greater than 0."),
  laborCost: z.coerce.number().min(0).default(0),
  overheadCost: z.coerce.number().min(0).default(0),
  producedAt: z.coerce.date(),
  notes: z.string().trim().optional(),
});

// Thrown inside the transaction to surface a friendly, rollback-safe message.
class BusinessError extends Error {}

export async function createProduction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const parsed = schema.safeParse({
    productId: formData.get("productId"),
    qtyProduced: formData.get("qtyProduced"),
    laborCost: formData.get("laborCost") || 0,
    overheadCost: formData.get("overheadCost") || 0,
    producedAt: formData.get("producedAt"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const { productId, qtyProduced, laborCost, overheadCost, producedAt, notes } =
    parsed.data;
  const qtyMade = round3(qtyProduced);

  try {
    await db.transaction(async (tx) => {
      const product = await tx.query.products.findFirst({
        where: eq(products.id, productId),
        with: { recipeItems: { with: { material: true } } },
      });
      if (!product) throw new BusinessError("Product not found.");
      if (product.recipeItems.length === 0) {
        throw new BusinessError(
          "This product has no recipe yet. Add its materials first.",
        );
      }

      // 1. Check stock and compute material cost.
      let materialCost = 0;
      const consumption = product.recipeItems.map((line) => {
        const needed = round3(line.qtyPerUnit * qtyMade);
        const material = line.material;
        if (material.stockQty < needed) {
          throw new BusinessError(
            `Not enough ${material.name}: need ${formatQty(needed)} ${material.unit}, only ${formatQty(material.stockQty)} ${material.unit} in stock.`,
          );
        }
        const lineTotal = round2(needed * material.avgCost);
        materialCost += lineTotal;
        return {
          materialId: material.id,
          qty: needed,
          unitCost: material.avgCost,
          lineTotal,
          newStock: round3(material.stockQty - needed),
        };
      });

      materialCost = round2(materialCost);
      const totalCost = round2(materialCost + laborCost + overheadCost);
      const unitCost = round4(totalCost / qtyMade);

      // 2. Record the production run.
      const [run] = await tx
        .insert(productions)
        .values({
          productId,
          qtyProduced: qtyMade,
          materialCost,
          laborCost: round2(laborCost),
          overheadCost: round2(overheadCost),
          totalCost,
          unitCost,
          producedAt,
          notes: notes ?? null,
          createdBy: user.id,
        })
        .returning({ id: productions.id });

      // 3. Consume materials & record consumption lines.
      for (const c of consumption) {
        await tx.insert(productionConsumption).values({
          productionId: run.id,
          materialId: c.materialId,
          qty: c.qty,
          unitCost: c.unitCost,
          lineTotal: c.lineTotal,
        });
        await tx
          .update(materials)
          .set({ stockQty: c.newStock })
          .where(eq(materials.id, c.materialId));
      }

      // 4. Add finished goods, updating their weighted-average cost.
      const newAvg = weightedAverageCost(
        product.stockQty,
        product.avgCost,
        qtyMade,
        unitCost,
      );
      await tx
        .update(products)
        .set({ stockQty: round3(product.stockQty + qtyMade), avgCost: newAvg })
        .where(eq(products.id, productId));
    });
  } catch (err) {
    if (err instanceof BusinessError) return { error: err.message };
    throw err;
  }

  revalidatePath("/production");
  revalidatePath("/products");
  revalidatePath("/materials");
  revalidatePath("/dashboard");
  redirect("/production");
}
