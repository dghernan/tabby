import Anthropic from "@anthropic-ai/sdk";
import { get, put } from "@vercel/blob";
import { getBillRow, getBillView, isHost } from "@/lib/server/bills";
import { db } from "@/lib/server/db";
import { clientIp, fail, ok } from "@/lib/server/http";
import { allow } from "@/lib/server/ratelimit";
import { readReceipt, receiptReadingEnabled, SUPPORTED_IMAGE_TYPES } from "@/lib/server/receipt";
import { newId } from "@/lib/server/tokens";
import { expandReceiptLines, toCents } from "@/lib/money";
import { LIMITS, type ReceiptResponse } from "@/lib/types";

export const maxDuration = 60;

// Anyone with the bill link can view the receipt photo (the Blob store is private).
export async function GET(_req: Request, ctx: RouteContext<"/api/bills/[id]/receipt">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill?.receipt_image_url) return fail(404, "no receipt");
  const blob = await get(bill.receipt_image_url, { access: "private" });
  if (!blob?.stream) return fail(404, "no receipt");
  return new Response(blob.stream, {
    headers: {
      "Content-Type": blob.blob.contentType || "image/jpeg",
      // The URL changes (?k=) whenever a new photo is uploaded, so it can be cached.
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}

// Payer uploads the receipt photo (setup step 2). Stores it, then reads the items with Claude.
export async function POST(req: Request, ctx: RouteContext<"/api/bills/[id]/receipt">) {
  const { id } = await ctx.params;
  const bill = await getBillRow(id);
  if (!bill) return fail(404, "bill not found");
  if (!isHost(req, bill)) return fail(403, "only the payer can do that");
  if (bill.stage !== "setup") return fail(409, "go back to setup to change the receipt");

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("image");
    file = f instanceof File ? f : null;
  } catch {}
  if (!file || !file.type.startsWith("image/")) return fail(400, "that doesn't look like a photo");
  if (file.size > LIMITS.maxUploadBytes) return fail(413, "that photo is too big. try again (we shrink it first)");

  const bytes = Buffer.from(await file.arrayBuffer());
  const stored = await put(`receipts/${id}/receipt.jpg`, bytes, {
    access: "private",
    addRandomSuffix: true,
    contentType: file.type,
  });

  const sql = db();
  await sql`UPDATE bills SET receipt_image_url = ${stored.pathname}, version = version + 1, updated_at = now() WHERE id = ${id}`;

  const done = async (found: number | null, reason?: ReceiptResponse["reason"]) =>
    ok<ReceiptResponse>({ bill: (await getBillView(id))!, found, ...(reason ? { reason } : {}) });

  const mediaType = SUPPORTED_IMAGE_TYPES.find((t) => t === file.type);
  if (!receiptReadingEnabled()) return done(null, "unavailable");
  if (!mediaType) return done(null, "unreadable");
  if (!(await allow(`parse:bill:${id}`, 8, 3600)) || !(await allow(`parse:ip:${clientIp(req)}`, 20, 3600)))
    return done(null, "rate_limited");

  let parsed;
  try {
    parsed = await readReceipt(bytes, mediaType);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return done(null, "rate_limited");
    console.error("receipt parse failed", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return done(null, "unreadable");
  }

  const lines = expandReceiptLines(parsed?.items ?? []).slice(0, LIMITS.maxItems);
  if (!lines.length) return done(null, "unreadable");

  const clamp = (v: number | null | undefined) => {
    const c = toCents(v);
    return c !== null && c >= 0 && c <= LIMITS.maxPriceCents ? c : null;
  };
  const ids = lines.map(() => newId(9));
  await sql.transaction([
    sql`DELETE FROM items WHERE bill_id = ${id}`,
    sql`INSERT INTO items (id, bill_id, name, price_cents, sort_order)
        SELECT u.id, ${id}, u.name, u.price, u.ord
        FROM unnest(${ids}::text[], ${lines.map((l) => l.name)}::text[], ${lines.map((l) => l.priceCents)}::int[],
                    ${ids.map((_, i) => i)}::int[]) AS u(id, name, price, ord)`,
    sql`UPDATE bills SET
          tax_cents = ${clamp(parsed?.tax)}::int,  -- null if not printed: default 13% HST applies
          tip_cents = ${clamp(parsed?.tip)}::int,  -- null if not printed: default 18% tip applies
          receipt_subtotal_cents = ${clamp(parsed?.subtotal)}::int,
          setup_step = 'review', version = version + 1, updated_at = now()
        WHERE id = ${id}`,
  ]);
  return done(lines.length);
}
