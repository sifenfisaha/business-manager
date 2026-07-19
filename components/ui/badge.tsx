import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Tone = "neutral" | "positive" | "negative" | "warning" | "accent";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted ring-border-strong",
  positive: "bg-positive/10 text-positive ring-positive/25",
  negative: "bg-negative/10 text-negative ring-negative/25",
  warning: "bg-warning/15 text-warning ring-warning/30",
  accent: "bg-accent-soft text-accent ring-accent/25",
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
