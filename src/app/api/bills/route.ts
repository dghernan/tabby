import { db } from "@/lib/server/db";
import { fail, intIn, ok, readJson, str } from "@/lib/server/http";
import { hashToken, newId, newToken } from "@/lib/server/tokens";
import { EMAIL_RE, LIMITS, type CreateBillResponse } from "@/lib/types";

// Step 1 of payer setup: create the bill and the payer's person row.
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return fail(400, "bad request");
  const name = str(body.name, LIMITS.billName);
  const payerName = str(body.payerName, LIMITS.personName);
  const payEmail = str(body.payEmail, LIMITS.email);
  if (!name || !payerName || !EMAIL_RE.test(payEmail)) return fail(400, "fill in every field with a valid email");
  const payerHeadcount = intIn(body.payerHeadcount ?? 1, 1, LIMITS.maxHeadcount);
  const groupSize = intIn(body.groupSize, 1, LIMITS.maxGroupSize);
  if (!payerHeadcount || !groupSize) return fail(400, "add how many people are in the group");
  if (groupSize < payerHeadcount) return fail(400, "the group can't be smaller than the people you're covering");

  const id = newId(16);
  const personId = newId(9);
  const hostToken = newToken();
  const guestToken = newToken();

  const sql = db();
  await sql.transaction([
    sql`INSERT INTO bills (id, name, pay_email, payer_person_id, setup_step, host_token_hash, group_size)
        VALUES (${id}, ${name}, ${payEmail}, ${personId}, 'receipt', ${hashToken(hostToken)}, ${groupSize})`,
    sql`INSERT INTO people (id, bill_id, name, headcount) VALUES (${personId}, ${id}, ${payerName}, ${payerHeadcount})`,
    sql`INSERT INTO person_tokens (token_hash, person_id) VALUES (${hashToken(guestToken)}, ${personId})`,
  ]);

  return ok<CreateBillResponse>({ id, hostToken, guestToken, personId }, 201);
}
