"use client";
import { useState } from "react";
import { Counter } from "@/components/Counter";
import { api, saveCreds } from "@/lib/client/session";
import { inferHeadcount } from "@/lib/party";
import { LIMITS, type BillView, type JoinResponse } from "@/lib/types";

// "Join the bill": add a name, or tap an existing one on a new device.
export function JoinCard({ bill, setBill }: { bill: BillView; setBill: (b: BillView) => void }) {
  const [name, setName] = useState("");
  const [count, setCount] = useState(1);
  const [countTouched, setCountTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const locked = bill.stage === "locked";

  async function join(json: { name: string; headcount: number } | { personId: string }) {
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
          <p className="sub">paying for more than you? add everyone you&apos;re covering, then tap everything you all had.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) void join({ name: name.trim(), headcount: count });
            }}
          >
            <label className="lbl" htmlFor="jn">who&apos;s this for?</label>
            <input id="jn" value={name} placeholder="e.g. grace, or grace + cedrik" autoComplete="given-name"
              maxLength={LIMITS.personName}
              onChange={(e) => {
                setName(e.target.value);
                if (!countTouched) setCount(inferHeadcount(e.target.value));
              }} />
            <div className="count-row">
              <span className="small">how many people?</span>
              <Counter label="how many people" value={count} max={LIMITS.maxHeadcount}
                onChange={(n) => {
                  setCountTouched(true);
                  setCount(n);
                }} />
            </div>
            <button className="btn-acc btn-big" type="submit" disabled={busy || !name.trim()} style={{ marginTop: 12 }}>
              <span>{busy ? "joining…" : "join"}</span>
              <span aria-hidden="true">→</span>
            </button>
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
