"use client";
import { useEffect, useRef } from "react";
import { CloseIcon } from "@/components/icons";
import { formatMoney, type PersonTotal } from "@/lib/money";
import type { BillView, PersonView } from "@/lib/types";
import { TabLines } from "./TabLines";

// "Confirm your items" sheet over the claim screen.
export function ConfirmSheet({
  bill,
  people,
  meId,
  total,
  busy,
  error,
  onSettle,
  onClose,
}: {
  bill: BillView;
  people: Map<string, PersonView>;
  meId: string;
  total: PersonTotal;
  busy: boolean;
  error: string;
  onSettle: () => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const payer = people.get(bill.payerPersonId ?? "");
  const isPayer = meId === bill.payerPersonId;

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <span className="ctx" style={{ margin: "6px 0 0" }}>↳ your items · {bill.name.toLowerCase()}</span>
          <button ref={closeRef} className="sheet-close" aria-label="close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <h2 id="confirm-title" className="sheet-title">Confirm your items</h2>
        <TabLines bill={bill} people={people} meId={meId} total={total} />
        <div className="owe-box">
          <span>{isPayer ? "your share" : `you'll owe ${(payer?.name ?? "the payer").toLowerCase()}`}</span>
          <span className="owe">{formatMoney(total.totalCents)}</span>
        </div>
        {error && <p className="warn" role="alert">{error}</p>}
        <div className="sheet-actions">
          <button className="btn-acc btn-big" onClick={onSettle} disabled={busy}>
            <span>{busy ? "settling up…" : "settle up"}</span>
            <span aria-hidden="true">→</span>
          </button>
          <button className="btn-wide" onClick={onClose}>keep editing</button>
        </div>
      </div>
    </div>
  );
}
