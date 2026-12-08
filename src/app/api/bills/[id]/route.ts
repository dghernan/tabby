import { del, list } from "@vercel/blob";
import { getBillRow, getBillView, isHost } from "@/lib/server/bills";
import { db } from "@/lib/server/db";
import { fail, intIn, isCentsOrNull, ok, readJson, str } from "@/lib/server/http";
import { DEFAULT_TAX_PCT, DEFAULT_TIP_PCT, effectiveExtra } from "@/lib/money";
import { EMAIL_RE, LIMITS, type SetupStep } from "@/lib/types";

export async function GET(_req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { id } = await ctx.params;
  const view = await getBillView(id);
  return view ? ok(view) : fail(404, "bill not found");
}

const STEPS: SetupStep[] = ["name", "receipt", "review"];

// Payer-only edits during setup: bill details, setup step, and opening the tab.
export async function PATCH(req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  if (!isHost(req, bill)) return fail(403, "only the payer can do that");
  const body = await readJson(req);
  if (!body) return fail(400, "bad request");
  const sql = db();

  // Bill details (step 1).
  if ("name" in body || "payerName" in body || "payEmail" in body) {
    const name = str(body.name, LIMITS.billName);
    const payerName = str(body.payerName, LIMITS.personName);
    const payEmail = str(body.payEmail, LIMITS.email);
    if (!name || !payerName || !EMAIL_RE.test(payEmail)) return fail(400, "fill in every field with a valid email");
    const payerHeadcount = "payerHeadcount" in body ? intIn(body.payerHeadcount, 1, LIMITS.maxHeadcount) : null;
    if ("payerHeadcount" in body && !payerHeadcount) return fail(400, "bad headcount");
    await sql.transaction([
      sql`UPDATE bills SET name = ${name}, pay_email = ${payEmail} WHERE id = ${id}`,
      sql`UPDATE people SET name = ${payerName}, headcount = coalesce(${payerHeadcount}::int, headcount)
          WHERE id = ${bill.payer_person_id} AND bill_id = ${id}`,
    ]);
  }

  // Group size: set in step 1, adjustable any time from the invite card.
  if ("groupSize" in body) {
    const groupSize = intIn(body.groupSize, 1, LIMITS.maxGroupSize);
    if (!groupSize) return fail(400, "add how many people are in the group");
    await sql`UPDATE bills SET group_size = ${groupSize} WHERE id = ${id}`;
  }

  if ("setupStep" in body) {
    const step = body.setupStep as SetupStep;
    if (!STEPS.includes(step)) return fail(400, "bad step");
    if (bill.stage !== "setup") return fail(409, "the tab is already open");
    await sql`UPDATE bills SET setup_step = ${step} WHERE id = ${id}`;
  }

  if (body.stage === "claim") {
    if (bill.stage === "locked") return fail(409, "reopen the bill first");
    const [{ n, sub }] = (await sql`
      SELECT count(*)::int AS n, coalesce(sum(price_cents), 0)::int AS sub FROM items WHERE bill_id = ${id}`) as { n: number; sub: number }[];
    if (!n) return fail(400, "add at least one item first");
    // Lock in default tax/tip so guests see fixed amounts.
    await sql`UPDATE bills SET stage = 'claim',
      tax_cents = ${effectiveExtra(bill.tax_cents, sub, DEFAULT_TAX_PCT)},
      tip_cents = ${effectiveExtra(bill.tip_cents, sub, DEFAULT_TIP_PCT)}
      WHERE id = ${id}`;
  } else if (body.stage === "setup") {
    // "Back to edit the receipt" from the claim screen.
    if (bill.stage !== "claim") return fail(409, "can't go back to setup from here");
    await sql`UPDATE bills SET stage = 'setup', setup_step = 'review' WHERE id = ${id}`;
  } else if ("stage" in body) {
    return fail(400, "bad stage");
  }

  if ("taxCents" in body || "tipCents" in body) {
    const tax = body.taxCents ?? null;
    const tip = body.tipCents ?? null;
    if (!isCentsOrNull(tax, LIMITS.maxPriceCents) || !isCentsOrNull(tip, LIMITS.maxPriceCents))
      return fail(400, "tax and tip must be amounts");
    if (bill.stage !== "setup") return fail(409, "go back to setup to change tax or tip");
    await sql`UPDATE bills SET tax_cents = ${tax}::int, tip_cents = ${tip}::int WHERE id = ${id}`;
  }

  await sql`UPDATE bills SET version = version + 1, updated_at = now() WHERE id = ${id}`;
  return ok(await getBillView(id));
}

// Payer-only: delete the bill for everyone. People, items, claims and device tokens go with it
// (ON DELETE CASCADE); then every receipt photo uploaded for it (each re-upload left a copy).
export async function DELETE(req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  if (!isHost(req, bill)) return fail(403, "only the payer can delete this tabby");
  await db()`DELETE FROM bills WHERE id = ${id}`;
  try {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `receipts/${id}/`, cursor });
      if (page.blobs.length) await del(page.blobs.map((b) => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  } catch (e) {
    // The bill is already gone; a leftover photo is unreachable (it was only served through the bill).
    console.error("receipt cleanup failed", id, e);
  }
  return ok({ deleted: true });
}
