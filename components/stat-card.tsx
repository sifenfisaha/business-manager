import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type Tone = "default" | "positive" | "negative" | "accent";

const iconTone: Record<Tone, string> = {
  default: "bg-surface-2 text-muted",
  positive: "bg-positive/10 text-positive",
  negative: "bg-negative/10 text-negative",
  accent: "bg-accent-soft text-accent",
};

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
  valueClassName,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  tone?: Tone;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted">{label}</p>
        <div
          className={cn(
            "flex size-8 items-center justify-center rounded-md",
            iconTone[tone],
          )}
        >
          <Icon className="size-4" />
        </div>
      </div>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight tabular",
          valueClassName,
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}
