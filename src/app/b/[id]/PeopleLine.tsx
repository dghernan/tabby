"use client";
import { useState } from "react";
import { LIMITS } from "@/lib/types";

// "14 of 20 people here · 3 of 9 settled up" under the progress bar. The payer can change the group size here.
export function PeopleLine({
  text,
  groupSize,
  canEdit,
  onSave,
}: {
  text: string;
  groupSize: number | null;
  canEdit: boolean;
  onSave: (n: number) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [size, setSize] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!editing) {
    return (
      <p className="small people-line">
        {text}
        {canEdit && (
          <>
            {" · "}
            <button className="lnk lnk-inline" onClick={() => { setSize(String(groupSize ?? "")); setErr(""); setEditing(true); }}>
              {groupSize ? "change" : "set group size"}
            </button>
          </>
        )}
      </p>
    );
  }

  return (
    <form
      className="people-edit"
      onSubmit={async (e) => {
        e.preventDefault();
        const n = Number(size);
        if (!Number.isInteger(n) || n < 1 || n > LIMITS.maxGroupSize) return setErr("enter how many people ate");
        setBusy(true);
        try {
          await onSave(n);
          setEditing(false);
        } catch (e) {
          setErr(e instanceof Error ? e.message : "couldn't save that.");
        }
        setBusy(false);
      }}
    >
      <label className="small" htmlFor="gs2">people in the group</label>
      <input id="gs2" inputMode="numeric" pattern="[0-9]*" value={size} autoFocus onChange={(e) => setSize(e.target.value)} />
      <button className="btn-sm btn-dark" type="submit" disabled={busy}>save</button>
      <button className="btn-sm" type="button" onClick={() => setEditing(false)}>cancel</button>
      {err && <p className="field-err" style={{ flexBasis: "100%" }}>{err}</p>}
    </form>
  );
}
