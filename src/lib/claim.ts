import { computeTotals, formatMoney, shareCents } from "./money";
import type { BillView, ItemView, PersonView } from "./types";

export function billTotals(bill: BillView) {
  return computeTotals({
    items: bill.items.map((i) => ({ id: i.id, priceCents: i.priceCents, claimers: i.claimers })),
    personIds: bill.people.map((p) => p.id),
    taxCents: bill.taxCents,
    tipCents: bill.tipCents,
    payerId: bill.payerPersonId,
    final: bill.stage === "locked",
  });
}

export const lower = (s: string) => s.toLowerCase();
export const initials = (name: string) => lower(name.trim()).slice(0, 2);

/** "you", "priya", "you + priya · $9.00 each", "mo · settled up", "nobody yet". */
export function whoLine(item: ItemView, people: Map<string, PersonView>, meId: string | null): string {
  const ids = [...item.claimers].sort((a, b) => (a === meId ? -1 : b === meId ? 1 : 0));
  if (!ids.length) return "nobody yet";
  const others = ids.filter((id) => id !== meId);
  if (ids.length === 1 && others.length === 1 && people.get(others[0])?.done) {
    return `${lower(people.get(others[0])!.name)} · settled up`;
  }
  const names = ids.map((id) => {
    if (id === meId) return "you";
    const p = people.get(id);
    return p ? lower(p.name) + (p.done ? " ✓" : "") : "someone";
  });
  return names.join(" + ") + (ids.length > 1 ? ` · ${formatMoney(shareCents(item.priceCents, ids.length))} each` : "");
}

/** Names of the people this person shares an item with ("priya, mo"). */
export const splitWith = (item: ItemView, people: Map<string, PersonView>, meId: string) =>
  item.claimers
    .filter((id) => id !== meId)
    .map((id) => lower(people.get(id)?.name ?? "someone"))
    .join(", ");

/** Settled-up people (other than me) on an item: claiming it is blocked. */
export const settledClaimers = (item: ItemView, people: Map<string, PersonView>, meId: string | null) =>
  item.claimers.filter((id) => id !== meId && people.get(id)?.done).map((id) => people.get(id)!.name);
