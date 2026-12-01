"use client";
import { useState } from "react";
import { api, saveCreds } from "@/lib/client/session";
import { LIMITS, type BillView, type JoinResponse } from "@/lib/types";

// "Join the bill": add a name, or tap an existing one on a new device.
export function JoinCard({ bill, setBill }: { bill: BillView; setBill: (b: BillView) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const locked = bill.stage === "locked";

  async function join(json: { name: string } | { personId: string }) {
    setBusy(true);
    setErr("");
    try {
      const res = await api<JoinResponse>(bill.id, `/api/bills/${bill.id}/people`, { json });
      saveCreds(bill.id, { personId: res.personId, guestToken: res.guestToken });
      setBill(res.bill);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "couldn't join. try again.");
      setBusy(false);
    }
  }

  return (
    <div className="card butter">
      <h2>{locked ? "find yourself" : "join the bill"}</h2>
      {!locked && (
        <>
          <p className="sub">add your name, then tap everything you had.</p>
          <form
            className="row"
            style={{ flexWrap: "nowrap" }}
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) void join({ name: name.trim() });
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="your name" autoComplete="given-name"
              maxLength={LIMITS.personName} aria-label="your name" />
            <button className="btn-acc" type="submit" disabled={busy || !name.trim()}>join</button>
          </form>
        </>
      )}
      {bill.people.length > 0 && (
        <>
          <p className="sub" style={{ margin: "14px 0 8px" }}>{locked ? "tap your name to see what you owe." : "already joined? tap your name."}</p>
          <div className="chips">
            {bill.people.map((p) => (
              <button key={p.id} className="btn-sm" disabled={busy} onClick={() => join({ personId: p.id })}>
                {p.name.toLowerCase()}
              </button>
            ))}
          </div>
        </>
      )}
      {err && <p className="warn" role="alert">{err}</p>}
    </div>
  );
}
