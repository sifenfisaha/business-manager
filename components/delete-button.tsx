"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { emptyFormState, type FormState } from "@/lib/actions/types";
import { cn } from "@/lib/utils";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

function Confirm({ onCancel }: { onCancel: () => void }) {
  const { pending } = useFormStatus();
  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="submit"
        disabled={pending}
        className="focus-ring inline-flex h-7 items-center gap-1 rounded-md bg-negative px-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
      >
        {pending && <Loader2 className="size-3 animate-spin" />}
        Confirm
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="focus-ring inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-muted hover:bg-surface-2"
      >
        Cancel
      </button>
    </span>
  );
}

export function DeleteButton({
  action,
  id,
  srLabel = "Delete",
  className,
}: {
  action: Action;
  id: string;
  srLabel?: string;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, emptyFormState);
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <form action={formAction} className="inline-flex items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <Confirm onCancel={() => setConfirming(false)} />
        {state.error && (
          <span className="max-w-[16rem] text-xs text-negative">
            {state.error}
          </span>
        )}
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      title={srLabel}
      className={cn(
        "focus-ring inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-negative/10 hover:text-negative",
        className,
      )}
    >
      <Trash2 className="size-4" />
      <span className="sr-only">{srLabel}</span>
    </button>
  );
}
