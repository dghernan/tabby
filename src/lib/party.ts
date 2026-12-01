/** Guess how many people a party name covers: "grace + cedrik" → 2, "sam, priya & mo" → 3, "alex" → 1. */
export function inferHeadcount(name: string): number {
  const parts = name
    .split(/\s*(?:\+|&|,|\band\b|\/)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
  return Math.max(1, Math.min(parts.length, 50));
}

export const peopleLabel = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
