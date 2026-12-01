import { getBillRow, getBillView, isHost, isId } from "@/lib/server/bills";
import { db } from "@/lib/server/db";
import { fail, isCents, isCentsOrNull, ok, readJson, str } from "@/lib/server/http";
import { LIMITS } from "@/lib/types";

// Payer saves the checked item list plus tax and tip (setup step 3).
// Items keep their ids, so claims on unchanged items survive an edit.
export async function PUT(req: Request, ctx: RouteContext<"/api/bills/[id]/items">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  if (!isHost(req, bill)) return fail(403, "only the payer can do that");
  if (bill.stage !== "setup") return fail(409, "go back to setup to edit items");
  const body = await readJson(req);
  if (!body || !Array.isArray(body.items) || body.items.length > LIMITS.maxItems) return fail(400, "bad items");
  // null tax/tip = use the default % of the items (13% HST, 18% tip) until the tab opens.
  const tax = body.taxCents ?? null;
  const tip = body.tipCents ?? null;
  if (!isCentsOrNull(tax, LIMITS.maxPriceCents) || !isCentsOrNull(tip, LIMITS.maxPriceCents))
    return fail(400, "tax and tip must be amounts");
  const hasSubtotal = "receiptSubtotalCents" in body;
  const subtotal = body.receiptSubtotalCents ?? null;
  if (hasSubtotal && subtotal !== null && !isCents(subtotal, LIMITS.maxPriceCents)) return fail(400, "bad subtotal");

  const ids: string[] = [];
  const names: string[] = [];
  const prices: number[] = [];
  for (const raw of body.items as Record<string, unknown>[]) {
    const name = str(raw?.name, LIMITS.itemName);
    if (!isId(raw?.id) || !name || !isCents(raw?.priceCents, LIMITS.maxPriceCents)) return fail(400, "every item needs a name and price");
    if (ids.includes(raw.id)) return fail(400, "duplicate item");
    ids.push(raw.id);
    names.push(name);
    prices.push(raw.priceCents);
  }
  const orders = ids.map((_, i) => i);

  const sql = db();
  await sql.transaction([
    sql`DELETE FROM items WHERE bill_id = ${id} AND NOT (id = ANY(${ids}::text[]))`,
    sql`INSERT INTO items (id, bill_id, name, price_cents, sort_order)
        SELECT u.id, ${id}, u.name, u.price, u.ord
        FROM unnest(${ids}::text[], ${names}::text[], ${prices}::int[], ${orders}::int[]) AS u(id, name, price, ord)
        ON CONFLICT (id) DO UPDATE SET name = excluded.name, price_cents = excluded.price_cents, sort_order = excluded.sort_order
        WHERE items.bill_id = excluded.bill_id`,
    hasSubtotal
      ? sql`UPDATE bills SET tax_cents = ${tax}::int, tip_cents = ${tip}::int, receipt_subtotal_cents = ${subtotal}::int,
              version = version + 1, updated_at = now() WHERE id = ${id}`
      : sql`UPDATE bills SET tax_cents = ${tax}::int, tip_cents = ${tip}::int,
              version = version + 1, updated_at = now() WHERE id = ${id}`,
  ]);

  return ok(await getBillView(id));
}
