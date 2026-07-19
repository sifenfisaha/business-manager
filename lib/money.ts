// Rounding helpers so stored numbers always match their column scale.

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

export function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

/**
 * Weighted-average cost after adding `inQty` units at `inUnitCost`
 * to existing `stockQty` valued at `avgCost` each.
 */
export function weightedAverageCost(
  stockQty: number,
  avgCost: number,
  inQty: number,
  inUnitCost: number,
): number {
  const newQty = stockQty + inQty;
  if (newQty <= 0) return round4(inUnitCost);
  return round4((stockQty * avgCost + inQty * inUnitCost) / newQty);
}
