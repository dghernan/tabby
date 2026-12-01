"use client";
import Link from "next/link";
import { useState } from "react";
import { NameForm } from "@/components/NameForm";
import { Stepper } from "@/components/Stepper";
import { api, parseCreds, useCredsRaw } from "@/lib/client/session";
import type { BillView } from "@/lib/types";
import { ClaimScreen } from "./ClaimScreen";
import { ReceiptStep } from "./ReceiptStep";
import { ReviewStep } from "./ReviewStep";
import { useBill } from "./useBill";

export function BillApp({ id }: { id: string }) {
  const creds = parseCreds(useCredsRaw(id));
  const isHost = !!creds?.hostToken;
  const [stageHint, setStageHint] = useState<BillView["stage"] | null>(null);
  // The payer edits setup locally, so don't let polling overwrite their draft.
  const { bill, setBill, error, mutate } = useBill(id, !(isHost && (stageHint ?? "setup") === "setup"));
  const [notice, setNotice] = useState("");

  if (bill && bill.stage !== stageHint) setStageHint(bill.stage);

  const me = bill?.people.find((p) => p.id === creds?.personId);
  const payer = bill?.people.find((p) => p.id === bill.payerPersonId);

  let body: React.ReactNode;
  if (!bill) {
    body =
      error?.status === 404 ? (
        <div className="card blush">
          <h2>can&apos;t find that tabby</h2>
          <p style={{ margin: 0 }}>double-check the link, or ask whoever paid to send it again.</p>
        </div>
      ) : error ? (
        <p className="warn" role="alert">{error.message}</p>
      ) : (
        <p className="sub" aria-live="polite">loading…</p>
      );
  } else if (bill.stage === "setup" && !isHost) {
    body = (
      <div className="card butter">
        <h2>{payer?.name ?? "the payer"} is still setting up the bill</h2>
        <p className="sub" style={{ margin: 0 }}>check back in a minute. this page updates on its own.</p>
      </div>
    );
  } else if (bill.stage === "setup") {
    const patch = async (json: object) => setBill(await api<BillView>(id, `/api/bills/${id}`, { method: "PATCH", json }));
    body = (
      <>
        {bill.setupStep === "name" && (
          <NameForm
            initial={{ name: bill.name, payerName: payer?.name ?? "", payerHeadcount: payer?.headcount, groupSize: bill.groupSize ?? undefined, payEmail: bill.payEmail }}
            submitLabel="next: upload receipt"
            onSubmit={(v) => patch({ ...v, setupStep: "receipt" })}
          />
        )}
        {bill.setupStep === "receipt" && <ReceiptStep bill={bill} patch={patch} setBill={setBill} setNotice={setNotice} />}
        {bill.setupStep === "review" && (
          <ReviewStep key={bill.receiptUrl ?? "manual"} bill={bill} patch={patch} setBill={setBill} notice={notice} setNotice={setNotice} />
        )}
      </>
    );
  } else {
    body = <ClaimScreen bill={bill} meId={me?.id ?? null} isHost={isHost} setBill={setBill} mutate={mutate} />;
  }

  return (
    <main className="page">
      <div className="topbar">
        <Link href="/tabs" className="wm" aria-label="tabby, your tabs">tabby</Link>
        {me &&
          (me.done && me.id !== bill?.payerPersonId && bill?.stage !== "setup" ? (
            <span className="chip">{bill?.name.toLowerCase()}</span>
          ) : (
            <span className="chip">you&apos;re {me.name.toLowerCase()}</span>
          ))}
      </div>
      {bill?.stage === "setup" && isHost && (
        <>
          <Stepper step={bill.setupStep} />
          <h1>{bill.name || "New tabby"}</h1>
        </>
      )}
      {body}
    </main>
  );
}
