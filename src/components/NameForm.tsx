"use client";
import { useState } from "react";
import { Counter } from "@/components/Counter";
import { inferHeadcount, peopleLabel } from "@/lib/party";
import { EMAIL_RE, LIMITS } from "@/lib/types";

export type NameValues = { name: string; payerName: string; payerHeadcount: number; groupSize: number; payEmail: string };

/** Setup step 1: bill name, who paid (and how many people they cover), group size, e-Transfer email. Create + edit. */
export function NameForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<NameValues>;
  submitLabel: string;
  onSubmit: (v: NameValues) => Promise<void>;
}) {
  const [v, setV] = useState({
    name: initial?.name ?? "",
    payerName: initial?.payerName ?? "",
    payerHeadcount: initial?.payerHeadcount ?? 1,
    groupSize: initial?.groupSize ? String(initial.groupSize) : "",
    payEmail: initial?.payEmail ?? "",
  });
  // The people count follows the name ("alex + jamie" → 2) until the payer changes it by hand.
  const [countTouched, setCountTouched] = useState(!!initial?.payerName);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const group = Number(v.groupSize);
  const groupOk = Number.isInteger(group) && group >= 1 && group <= LIMITS.maxGroupSize;
  const errors = {
    name: v.name.trim() ? "" : "give the bill a name",
    payerName: v.payerName.trim() ? "" : "add your name",
    groupSize: !groupOk
      ? "how many people ate, including you?"
      : group < v.payerHeadcount
        ? `the group can't be smaller than the ${peopleLabel(v.payerHeadcount)} you're covering`
        : "",
    payEmail: EMAIL_RE.test(v.payEmail.trim()) ? "" : "add the email you take e-transfers at",
  };
  type Field = keyof typeof errors;
  const show = (k: Field) => (tried ? errors[k] : "");
  const set = (k: "name" | "payEmail" | "groupSize") => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setBusy(true);
    setErr("");
    try {
      await onSubmit({
        name: v.name.trim(),
        payerName: v.payerName.trim(),
        payerHeadcount: v.payerHeadcount,
        groupSize: group,
        payEmail: v.payEmail.trim(),
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "something went wrong. try again.");
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <label className="lbl" htmlFor="bn">bill name</label>
      <input id="bn" value={v.name} onChange={set("name")} placeholder="e.g. sam's 30th" maxLength={LIMITS.billName}
        aria-invalid={!!show("name")} aria-describedby={show("name") ? "bn-err" : undefined} />
      {show("name") && <p className="field-err" id="bn-err">{show("name")}</p>}

      <label className="lbl" htmlFor="yn">your name (you paid)</label>
      <input id="yn" value={v.payerName} placeholder="e.g. alex, or alex + jamie" autoComplete="given-name"
        maxLength={LIMITS.personName} aria-invalid={!!show("payerName")} aria-describedby={show("payerName") ? "yn-err" : undefined}
        onChange={(e) => {
          const payerName = e.target.value;
          setV({ ...v, payerName, payerHeadcount: countTouched ? v.payerHeadcount : inferHeadcount(payerName) });
        }} />
      {show("payerName") && <p className="field-err" id="yn-err">{show("payerName")}</p>}
      <div className="count-row">
        <span className="small">people you&apos;re covering</span>
        <Counter label="people you're covering" value={v.payerHeadcount} max={LIMITS.maxHeadcount}
          onChange={(n) => {
            setCountTouched(true);
            setV({ ...v, payerHeadcount: n });
          }} />
      </div>

      <label className="lbl" htmlFor="gs">how many people in the group?</label>
      <input id="gs" inputMode="numeric" pattern="[0-9]*" value={v.groupSize} onChange={set("groupSize")} placeholder="e.g. 20"
        aria-invalid={!!show("groupSize")} aria-describedby={show("groupSize") ? "gs-err gs-note" : "gs-note"} className="num-input" />
      {show("groupSize") && <p className="field-err" id="gs-err">{show("groupSize")}</p>}
      <p className="small" id="gs-note" style={{ margin: "6px 0 0" }}>everyone who ate, including you. couples can join together.</p>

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
