"use client";
import { useState } from "react";
import { useCopy } from "@/lib/client/useCopy";
import type { BillView } from "@/lib/types";

// Shown to the payer at the top of the claim screen: copy a ready-to-send invite for the group chat.
export function InviteCard({ bill }: { bill: BillView }) {
  const [open, setOpen] = useState(true);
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
      <p className="sub" style={{ margin: "6px 0 0" }}>copy this and send it to the group chat.</p>
      <p className="invite-text">{message}</p>
      <button className={"btn-acc btn-big btn-copy" + btnClass("msg")} onClick={() => copy(message, "msg")}>
        <span aria-live="polite">{label("msg", "copy invite text")}</span>
      </button>
      <button className="lnk" style={{ marginTop: 4 }} onClick={() => copy(link, "link")}>{label("link", "copy link only")}</button>
    </div>
  );
}
