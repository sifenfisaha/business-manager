import { z } from "zod";

/** Standard return shape for form Server Actions used with useActionState. */
export type FormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  message?: string;
};

export const emptyFormState: FormState = {};

/** Turn a ZodError into our fieldErrors shape. */
export function zodFieldErrors(error: z.ZodError): FormState {
  const flat = z.flattenError(error);
  return {
    fieldErrors: flat.fieldErrors as Record<string, string[]>,
    error: "Please fix the highlighted fields.",
  };
}
