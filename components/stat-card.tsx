import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type Tone = "default" | "positive" | "negative" | "accent";

const iconTone: Record<Tone, string> = {
  default: "bg-surface-2 text-muted ring-border",
  positive: "bg-positive/10 text-positive ring-positive/20",
  negative: "bg-negative/10 text-negative ring-negative/20",
  accent: "bg-accent-soft text-accent ring-accent/20",
};

const accentBar: Record<Tone, string> = {
  default: "bg-border-strong",
  positive: "bg-positive",
  negative: "bg-negative",
  accent: "bg-accent",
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
    <div className="group relative overflow-hidden rounded-lg border border-border bg-surface p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md">
      {/* tone accent rail */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-0.5 opacity-70",
          accentBar[tone],
        )}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted">{label}</p>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-lg ring-1 ring-inset transition-transform duration-200 group-hover:scale-105",
            iconTone[tone],
          )}
        >
          <Icon className="size-[18px]" />
        </div>
      </div>
      <p
        className={cn(
          "mt-2.5 text-2xl font-semibold leading-none tracking-tight tabular",
          valueClassName,
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-1.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}
