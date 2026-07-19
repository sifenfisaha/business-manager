"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { suppliers } from "@/lib/db/schema";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  address: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

function parse(formData: FormData) {
  return schema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    address: formData.get("address") || undefined,
    notes: formData.get("notes") || undefined,
  });
}

export async function createSupplier(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return zodFieldErrors(parsed.error);

  await db.insert(suppliers).values(parsed.data);
  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export async function updateSupplier(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) return zodFieldErrors(parsed.error);

  await db.update(suppliers).set(parsed.data).where(eq(suppliers.id, id));
  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export async function deleteSupplier(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  } catch {
    return {
      error:
        "Can't delete this supplier because it's linked to existing purchases.",
    };
  }
  revalidatePath("/suppliers");
  return { ok: true };
}
