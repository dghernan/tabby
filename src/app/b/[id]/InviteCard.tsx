"use client";
import { useState } from "react";
import { useCopy } from "@/lib/client/useCopy";
import type { BillView } from "@/lib/types";

// Shown to the payer at the top of the claim screen.
export function InviteCard({ bill }: { bill: BillView }) {
  const [open, setOpen] = useState(true);
  const { copy, label } = useCopy();
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/b/${bill.id}`;
  const message = `join the bill for ${bill.name.toLowerCase()} 🎉 open the link, add your name, tap what you had and settle up. totals include tax & tip.\n${link}`;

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
      <p className="sub" style={{ margin: "6px 0 0" }}>send this link to the group chat. everyone adds their name and claims what they had.</p>
      <p className="linkbox">{link}</p>
      <div className="row">
        <button className="btn-acc" onClick={() => copy(link, "link")}>{label("link", "🔗 copy link")}</button>
        <button onClick={() => copy(message, "msg")}>{label("msg", "copy invite message")}</button>
      </div>
    </div>
  );
}
