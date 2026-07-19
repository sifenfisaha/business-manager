"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hasAnyUser, requireOwner } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { type FormState, zodFieldErrors } from "@/lib/actions/types";

const credentialsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const loginSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password."),
});

/** First-run: create the owner account. Only allowed when no users exist. */
export async function setupOwner(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (await hasAnyUser()) {
    return { error: "An account already exists. Please sign in instead." };
  }

  const parsed = credentialsSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const { name, email, password } = parsed.data;
  const passwordHash = await hashPassword(password);

  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash, role: "owner" })
    .returning({ id: users.id });

  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const { email, password } = parsed.data;
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  // Constant-ish response to avoid leaking which emails exist.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Incorrect email or password." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}

/** Owner-only: add a staff (or another owner) account. */
export async function createStaff(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();

  const schema = credentialsSchema.extend({
    role: z.enum(["owner", "staff"]),
  });
  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role") ?? "staff",
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);

  const { name, email, password, role } = parsed.data;

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  if (existing) {
    return { fieldErrors: { email: ["That email is already in use."] } };
  }

  const passwordHash = await hashPassword(password);
  await db.insert(users).values({ name, email, passwordHash, role });

  return { ok: true, message: `${name} can now sign in.` };
}
