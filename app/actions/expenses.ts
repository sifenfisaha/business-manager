"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { expenses } from "@/lib/db/schema";
import { round2 } from "@/lib/money";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const schema = z.object({
  category: z.string().trim().min(1, "Category is required."),
  amount: z.coerce.number().positive("Amount must be greater than 0."),
  spentAt: z.coerce.date(),
  notes: z.string().trim().optional(),
});

export async function createExpense(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    category: formData.get("category"),
    amount: formData.get("amount"),
    spentAt: formData.get("spentAt"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  await db.insert(expenses).values({
    category: parsed.data.category,
    amount: round2(parsed.data.amount),
    spentAt: parsed.data.spentAt,
    notes: parsed.data.notes ?? null,
    createdBy: user.id,
  });

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { ok: true, message: "Expense recorded." };
}

export async function deleteExpense(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  await db.delete(expenses).where(eq(expenses.id, id));
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { ok: true };
}
