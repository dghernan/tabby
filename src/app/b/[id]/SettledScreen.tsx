"use client";
import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { useCopy } from "@/lib/client/useCopy";
import { formatMoney, plainAmount, type PersonTotal } from "@/lib/money";
import type { BillView, PersonView } from "@/lib/types";
import { TabLines } from "./TabLines";

// Guest view after settling up: what to send, where, and their breakdown.
export function SettledScreen({
  bill,
  people,
  me,
  total,
  onEdit,
  onSent,
}: {
  bill: BillView;
  people: Map<string, PersonView>;
  me: PersonView;
  total: PersonTotal;
  onEdit: () => Promise<void>;
  onSent: (sent: boolean) => Promise<void>;
}) {
  const { copy, label, btnClass } = useCopy();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const payerName = (people.get(bill.payerPersonId ?? "")?.name ?? "the payer").toLowerCase();
  const amount = formatMoney(total.totalCents);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "something went wrong. try again.");
    }
    setBusy(false);
  };

  return (
    <>
      <div className="settled-head">
        <span className="done-circle"><CheckIcon size={34} /></span>
        <h1 className="settled-title">You&apos;re settled up.</h1>
        <p style={{ margin: 0 }}>now send {payerName} your share!!</p>
      </div>

      <div className="pay-card">
        <div className="row between" style={{ alignItems: "flex-end" }}>
          <span className="small">amount</span>
          <span className="owe">{amount}</span>
        </div>
        <div className="pay-to">
          <span className="small">↳ interac e-transfer to</span>
          <span className="pay-email">{bill.payEmail}</span>
        </div>
        <div className="pay-buttons">
          <button className={"btn-acc btn-copy" + btnClass("email")} onClick={() => copy(bill.payEmail, "email")}>
            <span aria-live="polite">{label("email", "copy email")}</span>
          </button>
          <button className={"btn-copy" + btnClass("amt")} onClick={() => copy(plainAmount(total.totalCents), "amt")}>
            <span aria-live="polite">{label("amt", `copy ${amount}`)}</span>
          </button>
        </div>
      </div>

      <div style={{ padding: "0 4px" }}>
        <p className="small" style={{ margin: "0 0 4px" }}>↳ your tab</p>
        <TabLines bill={bill} people={people} meId={me.id} total={total} showTotal />
      </div>

      {err && <p className="warn" role="alert">{err}</p>}

      <div className="act">
        <div className="act-stack">
          {me.sent ? (
            <button className="btn-big btn-wide" disabled={busy} onClick={() => run(() => onSent(false))}>
              <span>✓ sent. tap to undo</span>
            </button>
          ) : (
            <button className="btn-dark btn-big" disabled={busy} onClick={() => run(() => onSent(true))}>
              <span>i&apos;ve sent it</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
          {bill.stage === "claim" && (
            <button className="lnk" disabled={busy} onClick={() => run(onEdit)}>edit my items</button>
          )}
        </div>
      </div>
    </>
  );
}
