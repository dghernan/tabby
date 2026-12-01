"use client";
import { useState } from "react";
import { api, rid } from "@/lib/client/session";
import { shrink } from "@/lib/client/shrink";
import { SAMPLE_ITEMS, showSample } from "@/lib/sample";
import type { BillView, ReceiptResponse } from "@/lib/types";

const FAIL_MSG = {
  unreadable: "Couldn't read that photo. Try a flatter, brighter shot, or add items by hand.",
  rate_limited: "too many tries. wait a minute, then try again, or add items by hand.",
};

// Setup step 2: upload the receipt photo (read by Claude on the server), or skip to typing items.
export function ReceiptStep({
  bill,
  patch,
  setBill,
  setNotice,
}: {
  bill: BillView;
  patch: (json: object) => Promise<void>;
  setBill: (b: BillView) => void;
  setNotice: (s: string) => void;
}) {
  const [busy, setBusy] = useState<"" | "reading" | "other">("");
  const [msg, setMsg] = useState("");

  async function run(kind: "reading" | "other", fn: () => Promise<void>) {
    setBusy(kind);
    setMsg("");
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "something went wrong. try again.");
    }
    setBusy("");
  }

  const upload = (file: File | undefined) =>
    file &&
    run("reading", async () => {
      const img = await shrink(file);
      const form = new FormData();
      form.append("image", img, "receipt.jpg");
      const res = await api<ReceiptResponse>(bill.id, `/api/bills/${bill.id}/receipt`, { form });
      if (res.found) {
        const defaults = [res.bill.taxIsDefault && "13% HST", res.bill.tipIsDefault && "18% tip"].filter(Boolean);
        setNotice(
          `found ${res.found} item${res.found === 1 ? "" : "s"}.` +
            (defaults.length ? ` ${defaults.join(" and ")} added since the receipt didn't show ${defaults.length > 1 ? "them" : "it"}.` : ""),
        );
        setBill(res.bill);
      } else if (res.reason === "unavailable") {
        setNotice("receipt reading isn't switched on yet, so add the items by hand. your photo is pinned at the top.");
        await patch({ setupStep: "review" });
      } else {
        setBill(res.bill);
        setMsg(FAIL_MSG[res.reason === "rate_limited" ? "rate_limited" : "unreadable"]);
      }
    });

  const loadSample = () =>
    run("other", async () => {
      const sub = SAMPLE_ITEMS.reduce((a, [, c]) => a + c, 0);
      await api(bill.id, `/api/bills/${bill.id}/items`, {
        method: "PUT",
        json: {
          items: SAMPLE_ITEMS.map(([name, priceCents]) => ({ id: rid(), name, priceCents })),
          taxCents: null, // defaults: 13% HST, 18% tip
          tipCents: null,
          receiptSubtotalCents: sub,
        },
      });
      setNotice("sample receipt loaded.");
      await patch({ setupStep: "review" });
    });

  return (
    <>
      <div className="card butter">
        <h2>upload the receipt</h2>
        <p className="sub">take a flat, well-lit photo of the itemized bill. we&apos;ll pull out every item for you to check.</p>
        <label className={"btn btn-acc btn-big file" + (busy ? " is-busy" : "")} aria-disabled={!!busy}>
          <span>{busy === "reading" ? "reading the receipt…" : "📷 upload receipt photo"}</span>
          <span aria-hidden="true">→</span>
          <input
            type="file"
            accept="image/*"
            disabled={!!busy}
            aria-label="upload receipt photo"
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <p className="sub" aria-live="polite" style={{ margin: msg || busy === "reading" ? "10px 0 0" : 0 }}>
          {busy === "reading" ? "this takes a few seconds…" : ""}
        </p>
        {msg && <p className="warn" role="alert">{msg}</p>}
        <div className="row between" style={{ marginTop: 6 }}>
          <button className="lnk" disabled={!!busy} onClick={() => run("other", () => patch({ setupStep: "review" }))}>
            enter items by hand
          </button>
          {showSample && (
            <button className="lnk" disabled={!!busy} onClick={loadSample}>
              use a sample receipt
            </button>
          )}
        </div>
      </div>
      <button className="lnk" disabled={!!busy} onClick={() => run("other", () => patch({ setupStep: "name" }))}>
        ← back
      </button>
    </>
  );
}
