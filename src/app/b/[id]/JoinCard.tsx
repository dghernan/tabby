"use client";
import { useState } from "react";
import { PartyNames } from "@/components/PartyNames";
import { api, saveCreds } from "@/lib/client/session";
import type { BillView, JoinResponse } from "@/lib/types";

// "Join the bill": add a name, or tap an existing one on a new device.
export function JoinCard({ bill, setBill }: { bill: BillView; setBill: (b: BillView) => void }) {
  const [names, setNames] = useState<string[]>([""]);
  const filled = names.map((n) => n.trim()).filter(Boolean);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const locked = bill.stage === "locked";

  async function join(json: { names: string[] } | { personId: string }) {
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
          <p className="sub">paying for a partner or friend too? add them so the count is right, then tap everything you all had.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (filled.length) void join({ names: filled });
            }}
          >
            <PartyNames idPrefix="jn" names={names} onChange={setNames} />
            <button className="btn-acc btn-big" type="submit" disabled={busy || !filled.length} style={{ marginTop: 14 }}>
              <span>{busy ? "joining…" : filled.length > 1 ? `join as ${filled.join(" + ").toLowerCase()}` : "join"}</span>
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
