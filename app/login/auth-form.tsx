"use client";

import { useActionState } from "react";

import { login, setupOwner } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyFormState } from "@/lib/actions/types";

export function AuthForm({ mode }: { mode: "setup" | "login" }) {
  const action = mode === "setup" ? setupOwner : login;
  const [state, formAction] = useActionState(action, emptyFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormMessage error={state.error} />

      {mode === "setup" && (
        <Field label="Your name" htmlFor="name" error={state.fieldErrors?.name}>
          <Input id="name" name="name" placeholder="e.g. Sara" autoFocus />
        </Field>
      )}

      <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="you@business.com"
          autoComplete="email"
          autoFocus={mode === "login"}
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        error={state.fieldErrors?.password}
        hint={mode === "setup" ? "At least 8 characters." : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "setup" ? "new-password" : "current-password"}
        />
      </Field>

      <SubmitButton
        className="mt-1 w-full"
        pendingText={mode === "setup" ? "Creating…" : "Signing in…"}
      >
        {mode === "setup" ? "Create owner account" : "Sign in"}
      </SubmitButton>
    </form>
  );
}
