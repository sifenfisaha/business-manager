import { Boxes } from "lucide-react";
import { redirect } from "next/navigation";

import { getCurrentUser, hasAnyUser } from "@/lib/auth";

import { AuthForm } from "./auth-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  const setupNeeded = !(await hasAnyUser());
  const mode = setupNeeded ? "setup" : "login";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Boxes className="size-6" />
          </div>
          <h1 className="mt-3 text-lg font-semibold tracking-tight">
            Business Manager
          </h1>
          <p className="mt-1 text-sm text-muted">
            {setupNeeded
              ? "Let's set up your owner account to get started."
              : "Sign in to manage inventory, production & profit."}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm">
          <AuthForm mode={mode} />
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          {setupNeeded
            ? "This first account is the business owner."
            : "Staff accounts are created by the owner in Settings → Team."}
        </p>
      </div>
    </main>
  );
}
