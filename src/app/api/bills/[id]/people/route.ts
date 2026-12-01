import { bump, getBillRow, getBillView, isId } from "@/lib/server/bills";
import { db } from "@/lib/server/db";
import { clientIp, fail, intIn, ok, readJson, str } from "@/lib/server/http";
import { allow } from "@/lib/server/ratelimit";
import { hashToken, newId, newToken } from "@/lib/server/tokens";
import { LIMITS, type JoinResponse } from "@/lib/types";

// Join the bill: { name } adds a new person (or signs in as an existing one with the same name);
// { personId } is "already joined? tap your name" on another device. Either way this device gets a guest token.
export async function POST(req: Request, ctx: RouteContext<"/api/bills/[id]/people">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  if (bill.stage === "setup") return fail(409, "the bill isn't open yet");
  const body = await readJson(req);
  if (!body) return fail(400, "bad request");
  if (!(await allow(`join:ip:${clientIp(req)}`, 60, 3600))) return fail(429, "too many tries. wait a minute.");

  const sql = db();
  let personId: string | null = null;
  if (isId(body.personId)) {
    const rows = (await sql`SELECT id FROM people WHERE id = ${body.personId} AND bill_id = ${id}`) as { id: string }[];
    personId = rows[0]?.id ?? null;
    if (!personId) return fail(404, "that person isn't on this bill");
  } else {
    const name = str(body.name, LIMITS.personName);
    if (!name) return fail(400, "add your name");
    const headcount = intIn(body.headcount ?? 1, 1, LIMITS.maxHeadcount);
    if (!headcount) return fail(400, "how many people is this for?");
    const existing = (await sql`SELECT id FROM people WHERE bill_id = ${id} AND lower(name) = lower(${name})`) as { id: string }[];
    if (existing[0]) {
      personId = existing[0].id;
    } else {
      if (bill.stage !== "claim") return fail(409, "the bill is final, so new people can't join");
      personId = newId(9);
      // ON CONFLICT: two phones joining with the same name at once.
      const ins = (await sql`
        INSERT INTO people (id, bill_id, name, headcount) VALUES (${personId}, ${id}, ${name}, ${headcount})
        ON CONFLICT (bill_id, lower(name)) DO NOTHING RETURNING id`) as { id: string }[];
      if (!ins[0]) {
        const again = (await sql`SELECT id FROM people WHERE bill_id = ${id} AND lower(name) = lower(${name})`) as { id: string }[];
        personId = again[0].id;
      }
      await bump(id);
    }
  }

  const guestToken = newToken();
  await sql`INSERT INTO person_tokens (token_hash, person_id) VALUES (${hashToken(guestToken)}, ${personId})`;
  return ok<JoinResponse>({ personId, guestToken, bill: (await getBillView(id))! });
}
