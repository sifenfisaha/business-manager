// Formatting helpers. Currency is Ethiopian Birr (Br).

export function formatBirr(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return `Br ${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Compact currency for tight spaces, e.g. Br 12.5k */
export function formatBirrCompact(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  if (Math.abs(n) >= 1000) {
    return `Br ${n.toLocaleString("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    })}`;
  }
  return formatBirr(n);
}

/** Quantity with up to 3 decimals, trailing zeros trimmed. */
export function formatQty(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return n.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

export function formatQtyUnit(
  value: number | null | undefined,
  unit: string,
): string {
  return `${formatQty(value)} ${unit}`;
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPercent(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
}

/** For <input type="date"> default values. */
export function toDateInputValue(value: Date | string = new Date()): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toISOString().slice(0, 10);
}
