"use client";
import { useState } from "react";
import { EMAIL_RE, LIMITS } from "@/lib/types";

export type NameValues = { name: string; payerName: string; payEmail: string };

/** Setup step 1: bill name, payer name, payer e-Transfer email. Used to create and to edit. */
export function NameForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: NameValues;
  submitLabel: string;
  onSubmit: (v: NameValues) => Promise<void>;
}) {
  const [v, setV] = useState<NameValues>(initial ?? { name: "", payerName: "", payEmail: "" });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const errors = {
    name: v.name.trim() ? "" : "give the bill a name",
    payerName: v.payerName.trim() ? "" : "add your name",
    payEmail: EMAIL_RE.test(v.payEmail.trim()) ? "" : "add the email you take e-transfers at",
  };
  const show = (k: keyof NameValues) => (tried ? errors[k] : "");
  const set = (k: keyof NameValues) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (errors.name || errors.payerName || errors.payEmail) return;
    setBusy(true);
    setErr("");
    try {
      await onSubmit({ name: v.name.trim(), payerName: v.payerName.trim(), payEmail: v.payEmail.trim() });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "something went wrong. try again.");
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>name the tabby</h2>

      <label className="lbl" htmlFor="bn">bill name</label>
      <input id="bn" value={v.name} onChange={set("name")} placeholder="e.g. sam's 30th" maxLength={LIMITS.billName}
        aria-invalid={!!show("name")} aria-describedby={show("name") ? "bn-err" : undefined} />
      {show("name") && <p className="field-err" id="bn-err">{show("name")}</p>}

      <label className="lbl" htmlFor="yn">your name (you paid)</label>
      <input id="yn" value={v.payerName} onChange={set("payerName")} placeholder="e.g. alex" autoComplete="given-name"
        maxLength={LIMITS.personName} aria-invalid={!!show("payerName")} aria-describedby={show("payerName") ? "yn-err" : undefined} />
      {show("payerName") && <p className="field-err" id="yn-err">{show("payerName")}</p>}

      <label className="lbl" htmlFor="em">your e-transfer email</label>
      <input id="em" type="email" inputMode="email" autoComplete="email" value={v.payEmail} onChange={set("payEmail")}
        placeholder="you@example.com" maxLength={LIMITS.email} aria-invalid={!!show("payEmail")}
        aria-describedby={show("payEmail") ? "em-err em-note" : "em-note"} />
      {show("payEmail") && <p className="field-err" id="em-err">{show("payEmail")}</p>}
      <p className="small" id="em-note" style={{ margin: "6px 0 0" }}>
        heads up: anyone with the link can see this, so they know where to send the money.
      </p>

      {err && <p className="warn" role="alert">{err}</p>}
      <button className="btn-dark btn-big" type="submit" disabled={busy} style={{ marginTop: 16 }}>
        <span>{busy ? "saving…" : submitLabel}</span>
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
