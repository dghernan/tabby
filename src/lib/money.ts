// Money rules from SPEC.md. All amounts are integer cents.
// Shares are computed exactly (fractional cents) and rounded once per person.

export type MoneyItem = { id: string; priceCents: number; claimers: string[] };

export type PersonTotal = {
  itemsCents: number; // rounded sum of this person's item shares
  extrasCents: number; // tax + tip share (total - items, so the breakdown adds up)
  totalCents: number;
};

export type BillTotals = {
  per: Record<string, PersonTotal>;
  itemsTotalCents: number;
  claimedCents: number;
  unclaimedCents: number;
  /** Unclaimed items plus their tax + tip: the part of the bill nobody has claimed yet. */
  unclaimedTotalCents: number;
  unclaimedItemIds: string[];
  chargedCents: number;
};

export function computeTotals(opts: {
  items: MoneyItem[];
  personIds: string[];
  taxCents: number;
  tipCents: number;
  payerId: string | null;
  /** When true, the payer absorbs rounding so totals sum exactly to the amount charged. */
  final?: boolean;
}): BillTotals {
  const { items, personIds, taxCents, tipCents, payerId, final } = opts;
  const known = new Set(personIds);
  const exactSub: Record<string, number> = {};
  for (const id of personIds) exactSub[id] = 0;

  let itemsTotalCents = 0;
  let claimedCents = 0;
  const unclaimedItemIds: string[] = [];
  for (const it of items) {
    itemsTotalCents += it.priceCents;
    const claimers = it.claimers.filter((c) => known.has(c));
    if (!claimers.length) {
      unclaimedItemIds.push(it.id);
      continue;
    }
    claimedCents += it.priceCents;
    const share = it.priceCents / claimers.length;
    for (const c of claimers) exactSub[c] += share;
  }

  const extras = taxCents + tipCents;
  const chargedCents = itemsTotalCents + extras;
  const per: Record<string, PersonTotal> = {};
  for (const id of personIds) {
    // Proportional to the full items subtotal (not just claimed) so estimates stay stable.
    const exactExtras = itemsTotalCents ? (extras * exactSub[id]) / itemsTotalCents : 0;
    const totalCents = Math.round(exactSub[id] + exactExtras);
    const itemsCents = Math.round(exactSub[id]);
    per[id] = { itemsCents, extrasCents: totalCents - itemsCents, totalCents };
  }

  if (final && payerId && per[payerId]) {
    const others = personIds.filter((id) => id !== payerId).reduce((a, id) => a + per[id].totalCents, 0);
    const p = per[payerId];
    p.totalCents = chargedCents - others;
    p.extrasCents = p.totalCents - p.itemsCents;
  }

  // Everything not in someone's total, so shares + outstanding always add up to the amount charged.
  const coveredCents = personIds.reduce((a, id) => a + per[id].totalCents, 0);
  return {
    per,
    itemsTotalCents,
    claimedCents,
    unclaimedCents: itemsTotalCents - claimedCents,
    unclaimedTotalCents: unclaimedItemIds.length ? Math.max(0, chargedCents - coveredCents) : 0,
    unclaimedItemIds,
    chargedCents,
  };
}

/** One claimer's share of an item, for display ("$9.00 each"). */
export const shareCents = (priceCents: number, n: number) => (n ? Math.round(priceCents / n) : priceCents);

export const percentOf = (cents: number, pct: number) => Math.round((cents * pct) / 100);

/** Used when the receipt doesn't show tax or tip (and the payer hasn't typed one). */
export const DEFAULT_TAX_PCT = 13; // Ontario HST
export const DEFAULT_TIP_PCT = 18;

/** Stored tax/tip, or the default percentage of the items subtotal when not set (null). */
export const effectiveExtra = (stored: number | null, itemsCents: number, defaultPct: number) =>
  stored ?? percentOf(itemsCents, defaultPct);

/** Parse a user-typed or AI-returned dollar amount into cents. Returns null if not a number. */
export function toCents(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export function formatMoney(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  return (cents < 0 ? "-$" : "$") + Math.floor(abs / 100) + "." + String(abs % 100).padStart(2, "0");
}

/** "12.34" for copying into a banking app. */
export const plainAmount = (cents: number) => formatMoney(cents).replace(/^-?\$/, cents < 0 ? "-" : "");

export type ParsedLine = { name?: unknown; qty?: unknown; unit_price?: unknown };

/** Expand quantity lines into single units so different people can claim each one. */
export function expandReceiptLines(lines: ParsedLine[]): { name: string; priceCents: number }[] {
  const out: { name: string; priceCents: number }[] = [];
  for (const line of lines) {
    const priceCents = toCents(line.unit_price);
    if (priceCents === null || priceCents < 0) continue;
    const q = Math.max(1, Math.min(30, Math.round(Number(line.qty) || 1)));
    // Drop modifier/bullet marks the receipt prints in front of names ("+ add bacon" -> "add bacon").
    const base = String(line.name ?? "Item").replace(/^[\s+\-*•>]+/, "").trim().slice(0, 60) || "Item";
    for (let i = 0; i < q; i++) out.push({ name: q > 1 ? `${base} (${i + 1}/${q})` : base, priceCents });
  }
  return out;
}
