"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { useActionState } from "react";

import { createExpense } from "@/app/actions/expenses";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { emptyFormState } from "@/lib/actions/types";
import { toDateInputValue } from "@/lib/format";

export function ExpenseForm() {
  const [state, formAction] = useActionState(createExpense, emptyFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <FormMessage error={state.error} success={state.ok ? state.message : undefined} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Category"
          htmlFor="category"
          error={state.fieldErrors?.category}
        >
          <Select id="category" name="category" defaultValue="Rent">
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Amount (Br)"
          htmlFor="amount"
          error={state.fieldErrors?.amount}
        >
          <Input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
          />
        </Field>
      </div>

      <Field label="Date" htmlFor="spentAt" error={state.fieldErrors?.spentAt}>
        <Input
          id="spentAt"
          name="spentAt"
          type="date"
          defaultValue={toDateInputValue()}
        />
      </Field>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" placeholder="What was it for?" />
      </Field>

      <SubmitButton pendingText="Saving…">
        <Plus className="size-4" />
        Record expense
      </SubmitButton>
    </form>
  );
}
