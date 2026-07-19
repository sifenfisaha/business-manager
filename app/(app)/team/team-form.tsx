"use client";

import { UserPlus } from "lucide-react";
import { useEffect, useRef } from "react";
import { useActionState } from "react";

import { createStaff } from "@/app/actions/auth";
import { Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyFormState } from "@/lib/actions/types";

export function TeamForm() {
  const [state, formAction] = useActionState(createStaff, emptyFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <FormMessage
        error={state.error}
        success={state.ok ? state.message : undefined}
      />

      <Field label="Name" htmlFor="name" error={state.fieldErrors?.name}>
        <Input id="name" name="name" placeholder="Team member name" />
      </Field>

      <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Temporary password"
          htmlFor="password"
          error={state.fieldErrors?.password}
          hint="Share it with them; they can use it to sign in."
        >
          <Input id="password" name="password" type="text" />
        </Field>
        <Field label="Role" htmlFor="role">
          <Select id="role" name="role" defaultValue="staff">
            <option value="staff">Staff</option>
            <option value="owner">Owner</option>
          </Select>
        </Field>
      </div>

      <SubmitButton pendingText="Creating…">
        <UserPlus className="size-4" />
        Add member
      </SubmitButton>
    </form>
  );
}
