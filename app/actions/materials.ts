"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { materials } from "@/lib/db/schema";
import { round3, round4 } from "@/lib/money";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const baseSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  unit: z.string().trim().min(1, "Unit is required."),
  sku: z.string().trim().optional(),
  reorderLevel: z.coerce.number().min(0).default(0),
  notes: z.string().trim().optional(),
});

const createSchema = baseSchema.extend({
  openingQty: z.coerce.number().min(0).default(0),
  openingCost: z.coerce.number().min(0).default(0),
});

export async function createMaterial(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    unit: formData.get("unit"),
    sku: formData.get("sku") || undefined,
    reorderLevel: formData.get("reorderLevel") || 0,
    notes: formData.get("notes") || undefined,
    openingQty: formData.get("openingQty") || 0,
    openingCost: formData.get("openingCost") || 0,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const { openingQty, openingCost, ...rest } = parsed.data;
  await db.insert(materials).values({
    ...rest,
    reorderLevel: round3(rest.reorderLevel),
    stockQty: round3(openingQty),
    avgCost: round4(openingCost),
  });

  revalidatePath("/materials");
  revalidatePath("/dashboard");
  redirect("/materials");
}

export async function updateMaterial(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const parsed = baseSchema.safeParse({
    name: formData.get("name"),
    unit: formData.get("unit"),
    sku: formData.get("sku") || undefined,
    reorderLevel: formData.get("reorderLevel") || 0,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  await db
    .update(materials)
    .set({
      name: parsed.data.name,
      unit: parsed.data.unit,
      sku: parsed.data.sku ?? null,
      reorderLevel: round3(parsed.data.reorderLevel),
      notes: parsed.data.notes ?? null,
    })
    .where(eq(materials.id, id));

  revalidatePath("/materials");
  redirect("/materials");
}

export async function deleteMaterial(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(materials).where(eq(materials.id, id));
  } catch {
    return {
      error:
        "Can't delete this material because it's used in recipes, purchases or production.",
    };
  }
  revalidatePath("/materials");
  return { ok: true };
}
