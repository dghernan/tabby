"use client";
import { useEffect, useRef, useState } from "react";
import { AutoTextarea } from "@/components/AutoTextarea";
import { ReceiptPanel } from "@/components/Receipt";
import { api, rid } from "@/lib/client/session";
import { useKeepFocusVisible } from "@/lib/client/useKeepFocusVisible";
import { DEFAULT_TAX_PCT, DEFAULT_TIP_PCT, formatMoney, percentOf, toCents } from "@/lib/money";
import { LIMITS, type BillView } from "@/lib/types";

type Row = { id: string; name: string; price: string };
// taxAuto/tipAuto: following the default % of the items (saved as null) rather than a fixed amount.
type Draft = { rows: Row[]; tax: string; tip: string; taxAuto: boolean; tipAuto: boolean };

const itemsCents = (rows: Row[]) => rows.reduce((a, r) => a + (cents(r.price) ?? 0), 0);

const dollars = (c: number) => (c / 100).toFixed(2);
const cents = (s: string) => {
  const c = toCents(s);
  return c !== null && c >= 0 && c <= LIMITS.maxPriceCents ? c : null;
};

// Setup step 3: check items against the receipt, set tax and tip, then open the tab.
export function ReviewStep({
  bill,
  patch,
  setBill,
  notice,
  setNotice,
}: {
  bill: BillView;
  patch: (json: object) => Promise<void>;
  setBill: (b: BillView) => void;
  notice: string;
  setNotice: (s: string) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => ({
    rows: bill.items.map((i) => ({ id: i.id, name: i.name, price: dollars(i.priceCents) })),
    tax: dollars(bill.taxCents),
    tip: dollars(bill.tipCents),
    taxAuto: bill.taxIsDefault,
    tipAuto: bill.tipIsDefault,
  }));
  const [status, setStatus] = useState<"" | "saving" | "saved" | "error">("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { editing, focusProps } = useKeepFocusVisible();
  // "+ add item" puts the cursor in the new row with its placeholder name selected.
  const [focusRow, setFocusRow] = useState<string | null>(null);
  useEffect(() => {
    if (!focusRow) return;
    const el = document.querySelector<HTMLTextAreaElement>(`[data-row="${focusRow}"] textarea`);
    el?.focus();
    el?.select();
  }, [focusRow]);

  const priceCents = draft.rows.map((r) => cents(r.price));
  const subtotal = itemsCents(draft.rows);
  const taxC = draft.taxAuto ? percentOf(subtotal, DEFAULT_TAX_PCT) : cents(draft.tax);
  const tipC = draft.tipAuto ? percentOf(subtotal, DEFAULT_TIP_PCT) : cents(draft.tip);
  const rowsOk = draft.rows.every((r, i) => r.name.trim() && priceCents[i] !== null);
  const valid = draft.rows.length > 0 && rowsOk && taxC !== null && tipC !== null;

  async function save(d: Draft) {
    const rows = d.rows.map((r) => ({ id: r.id, name: r.name.trim(), priceCents: cents(r.price) }));
    const tax = d.taxAuto ? null : cents(d.tax);
    const tip = d.tipAuto ? null : cents(d.tip);
    if (rows.some((r) => !r.name || r.priceCents === null)) return false;
    if ((!d.taxAuto && tax === null) || (!d.tipAuto && tip === null)) return false;
    setStatus("saving");
    try {
      setBill(
        await api<BillView>(bill.id, `/api/bills/${bill.id}/items`, {
          method: "PUT",
          json: { items: rows, taxCents: tax, tipCents: tip },
        }),
      );
      setStatus("saved");
      return true;
    } catch (e) {
      setStatus("error");
      setErr(e instanceof Error ? e.message : "couldn't save. try again.");
      return false;
    }
  }

  function update(next: Draft) {
    setDraft(next);
    setErr("");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(next), 700);
  }
  const setRow = (id: string, patchRow: Partial<Row>) =>
    update({ ...draft, rows: draft.rows.map((r) => (r.id === id ? { ...r, ...patchRow } : r)) });

  async function openTab() {
    if (timer.current) clearTimeout(timer.current);
    if (!valid) {
      setErr(draft.rows.length ? "fix the highlighted items first." : "add at least one item.");
      return;
    }
    setBusy(true);
    try {
      if (await save(draft)) {
        await patch({ stage: "claim" });
        setNotice("");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "couldn't open the tab. try again.");
    }
    setBusy(false);
  }

  async function back() {
    if (timer.current) clearTimeout(timer.current);
    setBusy(true);
    try {
      if (valid) await save(draft);
      await patch({ setupStep: "receipt" });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "something went wrong.");
      setBusy(false);
    }
  }

  const rs = bill.receiptSubtotalCents;
  const total = subtotal + (taxC ?? 0) + (tipC ?? 0);

  return (
    <>
      {notice && <p className="sub" role="status">{notice}</p>}
      {bill.receiptUrl ? <ReceiptPanel url={bill.receiptUrl} compact={editing} /> : null}

      <div className="card butter" {...focusProps}>
        <h2>check the items</h2>
        <p className="sub">review line items parsed from the receipt, multiple quantities are split into individual line items</p>

        {draft.rows.length === 0 && <p className="sub">no items yet.</p>}
        {draft.rows.map((r, i) => (
          <div className="irow" key={r.id} data-row={r.id}>
            <AutoTextarea value={r.name} aria-label={`item ${i + 1} name`} maxLength={LIMITS.itemName} className="iname"
              aria-invalid={!r.name.trim()} onChange={(e) => setRow(r.id, { name: e.target.value })} />
            <input value={r.price} aria-label={`item ${i + 1} price`} inputMode="decimal" className="price"
              aria-invalid={priceCents[i] === null} onChange={(e) => setRow(r.id, { price: e.target.value })}
              onFocus={(e) => e.currentTarget.select()}
              onBlur={() => priceCents[i] !== null && r.price !== dollars(priceCents[i]!) && setRow(r.id, { price: dollars(priceCents[i]!) })} />
            <button className="btn-x" aria-label={`delete ${r.name || "item"}`}
              onClick={() => update({ ...draft, rows: draft.rows.filter((x) => x.id !== r.id) })}>×</button>
          </div>
        ))}
        <button className="btn-sm" disabled={draft.rows.length >= LIMITS.maxItems}
          onClick={() => {
            const id = rid();
            update({ ...draft, rows: [...draft.rows, { id, name: "new item", price: "0.00" }] });
            setFocusRow(id);
          }}>
          + add item
        </button>

        <div style={{ marginTop: 14 }}>
          <div className="tot"><span>items</span><b>{formatMoney(subtotal)}</b></div>
          {rs !== null &&
            (rs === subtotal ? (
              <p className="good small" style={{ margin: "6px 0" }}>✓ Matches the receipt subtotal</p>
            ) : (
              <p className="warn">
                receipt subtotal says {formatMoney(rs)}. Off by {formatMoney(subtotal - rs)}.
              </p>
            ))}
          <div className="tot">
            <span>tax</span>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className="btn-sm" aria-pressed={taxC === percentOf(subtotal, DEFAULT_TAX_PCT)}
                onClick={() => update({ ...draft, taxAuto: true, tax: dollars(percentOf(subtotal, DEFAULT_TAX_PCT)) })}>
                13% HST
              </button>
              <input className="price amt" inputMode="decimal" aria-label="tax" aria-invalid={taxC === null}
                value={draft.taxAuto ? dollars(taxC ?? 0) : draft.tax}
                onChange={(e) => update({ ...draft, taxAuto: false, tax: e.target.value })} />
            </div>
          </div>
          <div className="tot">
            <span>tip</span>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              {[15, 18, 20].map((p) => (
                <button key={p} className="btn-sm" aria-pressed={tipC === percentOf(subtotal, p)}
                  onClick={() =>
                    update(
                      p === DEFAULT_TIP_PCT
                        ? { ...draft, tipAuto: true, tip: dollars(percentOf(subtotal, p)) }
                        : { ...draft, tipAuto: false, tip: dollars(percentOf(subtotal, p)) },
                    )
                  }>
                  {p}%
                </button>
              ))}
              <input className="price amt" inputMode="decimal" aria-label="tip" aria-invalid={tipC === null}
                value={draft.tipAuto ? dollars(tipC ?? 0) : draft.tip}
                onChange={(e) => update({ ...draft, tipAuto: false, tip: e.target.value })} />
            </div>
          </div>
          <div className="tot big"><span>Total charged</span><b>{formatMoney(total)}</b></div>
          <p className="small" style={{ margin: 0 }}>
            make this match what hit your card. tips often go on the card machine, not the receipt. tip % is on pre-tax items.
          </p>
        </div>
        <p className="small" aria-live="polite" style={{ margin: "10px 0 0", minHeight: 20 }}>
          {status === "saving" ? "saving…" : status === "saved" ? "✓ saved" : ""}
        </p>
      </div>

      {err && <p className="warn" role="alert">{err}</p>}
      <button className="lnk" onClick={back} disabled={busy}>← back to receipt</button>

      <div className={"act" + (editing ? " act-hidden" : "")} aria-hidden={editing || undefined}>
        <div>
          <button className="btn-acc btn-big" onClick={openTab} disabled={busy} tabIndex={editing ? -1 : undefined}>
            <span>{busy ? "opening…" : "Looks right, open the tab"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </>
  );
}
