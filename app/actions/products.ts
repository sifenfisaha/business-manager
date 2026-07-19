"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { products, recipeItems } from "@/lib/db/schema";
import { round2, round4 } from "@/lib/money";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const recipeSchema = z.array(
  z.object({
    materialId: z.string().uuid(),
    qtyPerUnit: z.coerce.number().positive(),
  }),
);

const schema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  unit: z.string().trim().min(1, "Unit is required."),
  sku: z.string().trim().optional(),
  sellingPrice: z.coerce.number().min(0).default(0),
  notes: z.string().trim().optional(),
});

function parseRecipe(formData: FormData) {
  const raw = String(formData.get("recipe") ?? "[]");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { success: false as const };
  }
  const parsed = recipeSchema.safeParse(json);
  return parsed.success
    ? { success: true as const, data: parsed.data }
    : { success: false as const };
}

export async function createProduct(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const parsed = schema.safeParse({
    name: formData.get("name"),
    unit: formData.get("unit"),
    sku: formData.get("sku") || undefined,
    sellingPrice: formData.get("sellingPrice") || 0,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const recipe = parseRecipe(formData);
  if (!recipe.success) return { error: "The recipe is invalid." };

  await db.transaction(async (tx) => {
    const [product] = await tx
      .insert(products)
      .values({
        name: parsed.data.name,
        unit: parsed.data.unit,
        sku: parsed.data.sku ?? null,
        sellingPrice: round2(parsed.data.sellingPrice),
        notes: parsed.data.notes ?? null,
      })
      .returning({ id: products.id });

    if (recipe.data.length > 0) {
      await tx.insert(recipeItems).values(
        recipe.data.map((r) => ({
          productId: product.id,
          materialId: r.materialId,
          qtyPerUnit: round4(r.qtyPerUnit),
        })),
      );
    }
  });

  revalidatePath("/products");
  redirect("/products");
}

export async function updateProduct(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const parsed = schema.safeParse({
    name: formData.get("name"),
    unit: formData.get("unit"),
    sku: formData.get("sku") || undefined,
    sellingPrice: formData.get("sellingPrice") || 0,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const recipe = parseRecipe(formData);
  if (!recipe.success) return { error: "The recipe is invalid." };

  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        name: parsed.data.name,
        unit: parsed.data.unit,
        sku: parsed.data.sku ?? null,
        sellingPrice: round2(parsed.data.sellingPrice),
        notes: parsed.data.notes ?? null,
      })
      .where(eq(products.id, id));

    await tx.delete(recipeItems).where(eq(recipeItems.productId, id));
    if (recipe.data.length > 0) {
      await tx.insert(recipeItems).values(
        recipe.data.map((r) => ({
          productId: id,
          materialId: r.materialId,
          qtyPerUnit: round4(r.qtyPerUnit),
        })),
      );
    }
  });

  revalidatePath("/products");
  redirect("/products");
}

export async function deleteProduct(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(products).where(eq(products.id, id));
  } catch {
    return {
      error:
        "Can't delete this product because it has production or sales history.",
    };
  }
  revalidatePath("/products");
  return { ok: true };
}
