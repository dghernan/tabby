import { bump, getBillRow, getBillView, getMe, isId } from "@/lib/server/bills";
import { db } from "@/lib/server/db";
import { fail, ok, readJson } from "@/lib/server/http";

// Claim or unclaim one item for the person on this device: { itemId, claimed }.
export async function POST(req: Request, ctx: RouteContext<"/api/bills/[id]/claims">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  if (bill.stage !== "claim") return fail(409, bill.stage === "locked" ? "the bill is final" : "the bill isn't open yet");
  const me = await getMe(req, id);
  if (!me) return fail(403, "join the bill first");
  if (me.done) return fail(409, "you've settled up. tap 'edit my items' to change them.");
  const body = await readJson(req);
  if (!body || !isId(body.itemId) || typeof body.claimed !== "boolean") return fail(400, "bad request");

  const sql = db();
  const items = (await sql`SELECT id, name FROM items WHERE id = ${body.itemId} AND bill_id = ${id}`) as { id: string; name: string }[];
  if (!items[0]) return fail(404, "that item is gone. the payer may have edited the bill.");

  if (body.claimed) {
    // One statement, so a settled-up claimer can't sneak in between the check and the insert.
    await sql`
      INSERT INTO claims (item_id, person_id)
      SELECT ${body.itemId}, ${me.id}
      WHERE NOT EXISTS (
        SELECT 1 FROM claims c JOIN people p ON p.id = c.person_id
        WHERE c.item_id = ${body.itemId} AND p.done AND p.id <> ${me.id})
      ON CONFLICT DO NOTHING`;
    const mine = (await sql`SELECT 1 FROM claims WHERE item_id = ${body.itemId} AND person_id = ${me.id}`) as unknown[];
    if (!mine.length) {
      const settled = (await sql`
        SELECT p.name FROM claims c JOIN people p ON p.id = c.person_id
        WHERE c.item_id = ${body.itemId} AND p.done ORDER BY p.name`) as { name: string }[];
      const who = settled.map((s) => s.name).join(", ") || "someone";
      return fail(409, `${items[0].name} was already settled by ${who}. Ask them to tap 'Edit my items' to share it.`);
    }
  } else {
    await sql`DELETE FROM claims WHERE item_id = ${body.itemId} AND person_id = ${me.id}`;
  }

  await bump(id);
  return ok(await getBillView(id));
}
