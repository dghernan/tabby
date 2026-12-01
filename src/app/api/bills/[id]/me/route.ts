import { bump, getBillRow, getBillView, getMe } from "@/lib/server/bills";
import { db } from "@/lib/server/db";
import { fail, intIn, ok, partyFromNames, readJson } from "@/lib/server/http";
import { LIMITS } from "@/lib/types";

// The person on this device updates their own status:
// { done: true } settle up (freezes claims), { done: false } edit my items, { sent } "i've sent the e-transfer".
export async function PATCH(req: Request, ctx: RouteContext<"/api/bills/[id]/me">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  const me = await getMe(req, id);
  if (!me) return fail(403, "join the bill first");
  const body = await readJson(req);
  if (!body) return fail(400, "bad request");
  const sql = db();

  if ("done" in body) {
    if (typeof body.done !== "boolean") return fail(400, "bad request");
    if (bill.stage !== "claim") return fail(409, bill.stage === "locked" ? "the bill is final" : "the bill isn't open yet");
    if (body.done) {
      const [{ n }] = (await sql`SELECT count(*)::int AS n FROM claims c JOIN items i ON i.id = c.item_id
        WHERE c.person_id = ${me.id} AND i.bill_id = ${id}`) as { n: number }[];
      if (!n) return fail(400, "tap what you had first.");
    }
    await sql`UPDATE people SET done = ${body.done} WHERE id = ${me.id}`;
  }

  // Change who you're paying for: { names: ["grace", "cedrik"] }.
  if ("names" in body) {
    const party = partyFromNames(body.names, LIMITS.maxHeadcount, LIMITS.singleName, LIMITS.personName);
    if (!party) return fail(400, "add at least one name");
    if (bill.stage === "locked") return fail(409, "the bill is final");
    const taken = (await sql`SELECT 1 FROM people WHERE bill_id = ${id} AND lower(name) = lower(${party.name}) AND id <> ${me.id}`) as unknown[];
    if (taken.length) return fail(409, `someone already joined as ${party.name}`);
    await sql`UPDATE people SET name = ${party.name}, headcount = ${party.headcount} WHERE id = ${me.id}`;
  }

  if ("headcount" in body) {
    const headcount = intIn(body.headcount, 1, LIMITS.maxHeadcount);
    if (!headcount) return fail(400, "bad headcount");
    if (bill.stage === "locked") return fail(409, "the bill is final");
    await sql`UPDATE people SET headcount = ${headcount} WHERE id = ${me.id}`;
  }

  if ("sent" in body) {
    if (typeof body.sent !== "boolean") return fail(400, "bad request");
    if (bill.stage === "setup") return fail(409, "the bill isn't open yet");
    await sql`UPDATE people SET sent = ${body.sent} WHERE id = ${me.id}`;
  }

  await bump(id);
  return ok(await getBillView(id));
}
