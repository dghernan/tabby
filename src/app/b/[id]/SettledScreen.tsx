"use client";
import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Kicker } from "@/components/Kicker";
import { useCopy } from "@/lib/client/useCopy";
import { formatMoney, plainAmount, type PersonTotal } from "@/lib/money";
import type { BillView, PersonView } from "@/lib/types";
import { SettleCelebration } from "./SettleCelebration";
import { TabLines } from "./TabLines";

// Guest view after settling up: what to send, where, and their breakdown.
export function SettledScreen({
  bill,
  people,
  me,
  total,
  wholeTabLine,
  celebrate,
  onCelebrated,
  onViewAll,
  onEdit,
  onSent,
}: {
  bill: BillView;
  people: Map<string, PersonView>;
  me: PersonView;
  total: PersonTotal;
  /** Under "see the whole tab": what's still open, e.g. "1 item · $11.79 outstanding". */
  wholeTabLine: string;
  /** Play the settle-up animation (only right after settling). */
  celebrate: boolean;
  onCelebrated: () => void;
  onViewAll: () => void;
  onEdit: () => Promise<void>;
  onSent: (sent: boolean) => Promise<void>;
}) {
  const { copy, status } = useCopy();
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
      {celebrate && <SettleCelebration onDone={onCelebrated} />}
      <Kicker>{bill.name}</Kicker>
      <div className="settled-head">
        <div className="settled-line">
          <span className={"done-circle" + (celebrate ? " done-land" : "")}><CheckIcon size={18} /></span>
          <h1 className="settled-title">You&apos;re settled up.</h1>
        </div>
        <p className="settled-sub">now send {payerName} your share!!</p>
      </div>

      <div className="pay-card pay-rows">
        {[
          { k: "amt", label: "↳ amount", value: amount, text: plainAmount(total.totalCents), big: true },
          { k: "email", label: "↳ interac e-transfer to", value: bill.payEmail, text: bill.payEmail, big: false },
        ].map((r) => {
          const st = status(r.k);
          // the whole row is the copy button
          return (
            <button className={"pay-tap" + (st ? " is-" + st : "")} key={r.k} onClick={() => copy(r.text, r.k)}>
              <span className="pay-val">
                <span className="small">{st === "blocked" ? "couldn't copy. select it instead" : r.label}</span>
                <span className={r.big ? "pay-amt" : "pay-email"}>{r.value}</span>
              </span>
              <span className="pay-ic" aria-live="polite">
                {st === "copied" ? (
                  <>
                    <CheckIcon size={18} />
                    <span>copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon />
                    <span className="sr-only">copy</span>
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ padding: "0 4px" }}>
        <p className="small" style={{ margin: "0 0 4px" }}>↳ your tab</p>
        <TabLines bill={bill} people={people} meId={me.id} total={total} showTotal />
      </div>

      <button className="btn-big whole-link" onClick={onViewAll}>
        <span className="whole-link-txt">
          <span>see the whole tab</span>
          <span className="small">{wholeTabLine}</span>
        </span>
        <span aria-hidden="true">→</span>
      </button>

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
