import "server-only";
import { db } from "./db";
import { hashToken, tokenMatches } from "./tokens";
import { DEFAULT_TAX_PCT, DEFAULT_TIP_PCT, effectiveExtra } from "@/lib/money";
import type { BillView, ItemView, PersonView, SetupStep, Stage } from "@/lib/types";

type Row = Record<string, unknown>;

export type BillRow = {
  id: string;
  name: string;
  payer_person_id: string | null;
  pay_email: string;
  group_size: number | null;
  stage: Stage;
  setup_step: SetupStep;
  tax_cents: number | null;
  tip_cents: number | null;
  receipt_subtotal_cents: number | null;
  receipt_image_url: string | null; // Blob pathname (private store)
  host_token_hash: string;
  version: number;
  created_at: Date;
};

const ID_RE = /^[A-Za-z0-9_-]{6,64}$/;
export const isId = (v: unknown): v is string => typeof v === "string" && ID_RE.test(v);

export async function getBillRow(id: string): Promise<BillRow | null> {
  if (!isId(id)) return null;
  const rows = (await db()`SELECT * FROM bills WHERE id = ${id}`) as Row[];
  return (rows[0] as BillRow | undefined) ?? null;
}

export async function getBillView(id: string): Promise<BillView | null> {
  const sql = db();
  const bill = await getBillRow(id);
  if (!bill) return null;
  const [people, items, claims] = (await sql.transaction([
    sql`SELECT id, name, done, sent, paid, paid_amount_cents, headcount FROM people WHERE bill_id = ${id} ORDER BY created_at, id`,
    sql`SELECT id, name, price_cents FROM items WHERE bill_id = ${id} ORDER BY sort_order, id`,
    sql`SELECT c.item_id, c.person_id FROM claims c JOIN items i ON i.id = c.item_id WHERE i.bill_id = ${id}`,
  ])) as Row[][];

  const itemsCents = items.reduce((a, i) => a + (i.price_cents as number), 0);
  const claimers = new Map<string, string[]>();
  for (const c of claims) {
    const list = claimers.get(c.item_id as string) ?? [];
    list.push(c.person_id as string);
    claimers.set(c.item_id as string, list);
  }

  return {
    id: bill.id,
    name: bill.name,
    payEmail: bill.pay_email,
    payerPersonId: bill.payer_person_id,
    groupSize: bill.group_size,
    stage: bill.stage,
    setupStep: bill.setup_step,
    taxCents: effectiveExtra(bill.tax_cents, itemsCents, DEFAULT_TAX_PCT),
    tipCents: effectiveExtra(bill.tip_cents, itemsCents, DEFAULT_TIP_PCT),
    taxIsDefault: bill.tax_cents === null,
    tipIsDefault: bill.tip_cents === null,
    receiptSubtotalCents: bill.receipt_subtotal_cents,
    receiptUrl: bill.receipt_image_url
      ? `/api/bills/${bill.id}/receipt?k=${encodeURIComponent(bill.receipt_image_url.split("/").pop() ?? "")}`
      : null,
    createdAt: new Date(bill.created_at).toISOString(),
    version: bill.version,
    people: people.map(
      (p): PersonView => ({
        id: p.id as string,
        name: p.name as string,
        done: p.done as boolean,
        sent: p.sent as boolean,
        paid: p.paid as boolean,
        paidAmountCents: (p.paid_amount_cents as number | null) ?? null,
        headcount: (p.headcount as number) ?? 1,
      }),
    ),
    items: items.map(
      (i): ItemView => ({
        id: i.id as string,
        name: i.name as string,
        priceCents: i.price_cents as number,
        claimers: claimers.get(i.id as string) ?? [],
      }),
    ),
  };
}

export const isHost = (req: Request, bill: BillRow) => tokenMatches(req.headers.get("x-host-token"), bill.host_token_hash);

export type PersonRow = { id: string; name: string; done: boolean; sent: boolean; paid: boolean };

/** The person this device joined the bill as (via x-guest-token), or null. */
export async function getMe(req: Request, billId: string): Promise<PersonRow | null> {
  const token = req.headers.get("x-guest-token");
  if (!token) return null;
  const rows = (await db()`
    SELECT p.id, p.name, p.done, p.sent, p.paid FROM person_tokens t JOIN people p ON p.id = t.person_id
    WHERE t.token_hash = ${hashToken(token)} AND p.bill_id = ${billId}`) as PersonRow[];
  return rows[0] ?? null;
}

export const bump = (billId: string) => db()`UPDATE bills SET version = version + 1, updated_at = now() WHERE id = ${billId}`;
