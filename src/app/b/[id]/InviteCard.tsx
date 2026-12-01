"use client";
import { useState } from "react";
import { useCopy } from "@/lib/client/useCopy";
import { LIMITS, type BillView } from "@/lib/types";

// Shown to the payer at the top of the claim screen: copy a ready-to-send invite for the group chat.
export function InviteCard({
  bill,
  hereCount,
  onGroupSize,
}: {
  bill: BillView;
  hereCount: number;
  onGroupSize: (n: number) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const [size, setSize] = useState("");
  const [err, setErr] = useState("");
  const { copy, label, btnClass } = useCopy();
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/b/${bill.id}`;
  const message = `${bill.name.toLowerCase()} 🧾 tap what you had and see what you owe, tax + tip included:\n\n${link}`;

  if (!open) {
    return (
      <button className="btn-sm" style={{ marginBottom: 14 }} onClick={() => setOpen(true)}>
        🔗 invite the table
      </button>
    );
  }
  return (
    <div className="card butter">
      <div className="row between">
        <h2 style={{ margin: 0 }}>invite the table</h2>
        <button className="lnk" onClick={() => setOpen(false)}>hide</button>
      </div>
      <div className="row between group-line">
        {editing ? (
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault();
              const n = Number(size);
              if (!Number.isInteger(n) || n < 1 || n > LIMITS.maxGroupSize) return setErr("enter how many people ate");
              try {
                await onGroupSize(n);
                setEditing(false);
                setErr("");
              } catch (e) {
                setErr(e instanceof Error ? e.message : "couldn't save that.");
              }
            }}
          >
            <label className="small" htmlFor="gs2">people in the group</label>
            <input id="gs2" className="num-input" inputMode="numeric" pattern="[0-9]*" value={size} autoFocus
              onChange={(e) => setSize(e.target.value)} style={{ width: 80 }} />
            <button className="btn-sm" type="submit">save</button>
          </form>
        ) : (
          <>
            <span className="small">
              {bill.groupSize ? `${hereCount} of ${bill.groupSize} people here` : `${hereCount} here`}
            </span>
            <button className="lnk" onClick={() => { setSize(String(bill.groupSize ?? "")); setEditing(true); }}>
              {bill.groupSize ? "change" : "set group size"}
            </button>
          </>
        )}
      </div>
      {err && <p className="field-err">{err}</p>}
      <p className="sub" style={{ margin: "6px 0 0" }}>copy this and send it to the group chat.</p>
      <p className="invite-text">{message}</p>
      <button className={"btn-acc btn-big btn-copy" + btnClass("msg")} onClick={() => copy(message, "msg")}>
        <span aria-live="polite">{label("msg", "copy invite text")}</span>
      </button>
    </div>
  );
}
