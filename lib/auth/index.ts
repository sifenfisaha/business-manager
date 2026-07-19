import "server-only";

import { sql } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

import { getSessionUser, type SessionUser } from "./session";

export { getSessionUser } from "./session";
export type { SessionUser } from "./session";

export async function getCurrentUser(): Promise<SessionUser | null> {
  return getSessionUser();
}

/** Redirects to /login if there is no signed-in user. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** For owner-only actions (e.g. managing staff). */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "owner") {
    throw new Error("Only the business owner can perform this action.");
  }
  return user;
}

/** Whether any account exists yet (drives first-run owner setup). */
export async function hasAnyUser(): Promise<boolean> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users);
  return (row?.count ?? 0) > 0;
}
