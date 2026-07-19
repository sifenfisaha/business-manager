"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost" | "danger" | "accent";

export function SubmitButton({
  children,
  className,
  variant = "primary",
  pendingText,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: Variant;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses(variant, "md", className)}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      <span className={cn(pending && pendingText && "hidden sm:inline")}>
        {pending && pendingText ? pendingText : children}
      </span>
    </button>
  );
}
