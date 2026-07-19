"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { materials, purchaseItems, purchases } from "@/lib/db/schema";
import { round2, round3, round4, weightedAverageCost } from "@/lib/money";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const itemsSchema = z
  .array(
    z.object({
      materialId: z.string().uuid(),
      qty: z.coerce.number().positive(),
      unitCost: z.coerce.number().min(0),
    }),
  )
  .min(1);

const schema = z.object({
  supplierId: z.string().uuid().optional(),
  reference: z.string().trim().optional(),
  purchasedAt: z.coerce.date(),
  notes: z.string().trim().optional(),
});

export async function createPurchase(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const parsed = schema.safeParse({
    supplierId: formData.get("supplierId") || undefined,
    reference: formData.get("reference") || undefined,
    purchasedAt: formData.get("purchasedAt"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  let items: z.infer<typeof itemsSchema>;
  try {
    items = itemsSchema.parse(JSON.parse(String(formData.get("items") ?? "[]")));
  } catch {
    return { error: "Add at least one material with a quantity and cost." };
  }

  await db.transaction(async (tx) => {
    const [purchase] = await tx
      .insert(purchases)
      .values({
        supplierId: parsed.data.supplierId ?? null,
        reference: parsed.data.reference ?? null,
        purchasedAt: parsed.data.purchasedAt,
        notes: parsed.data.notes ?? null,
        totalCost: 0,
        createdBy: user.id,
      })
      .returning({ id: purchases.id });

    let total = 0;

    for (const item of items) {
      const qty = round3(item.qty);
      const unitCost = round4(item.unitCost);
      const lineTotal = round2(qty * unitCost);
      total += lineTotal;

      await tx.insert(purchaseItems).values({
        purchaseId: purchase.id,
        materialId: item.materialId,
        qty,
        unitCost,
        lineTotal,
      });

      // Update material inventory with weighted-average costing.
      const material = await tx.query.materials.findFirst({
        where: eq(materials.id, item.materialId),
      });
      if (!material) throw new Error("Material not found.");

      const newAvg = weightedAverageCost(
        material.stockQty,
        material.avgCost,
        qty,
        unitCost,
      );
      await tx
        .update(materials)
        .set({ stockQty: round3(material.stockQty + qty), avgCost: newAvg })
        .where(eq(materials.id, item.materialId));
    }

    await tx
      .update(purchases)
      .set({ totalCost: round2(total) })
      .where(eq(purchases.id, purchase.id));
  });

  revalidatePath("/purchases");
  revalidatePath("/materials");
  revalidatePath("/dashboard");
  redirect("/purchases");
}
