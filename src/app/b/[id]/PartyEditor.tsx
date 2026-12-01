"use client";
import { useState } from "react";
import { PartyNames, splitParty } from "@/components/PartyNames";

// In your own row of "the table": change who you're paying for (one name per person).
export function PartyEditor({ name, onSave }: { name: string; onSave: (names: string[]) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const filled = names.map((n) => n.trim()).filter(Boolean);

  if (!editing) {
    return (
      <button
        className="lnk"
        style={{ padding: "0 0 8px", minHeight: 36 }}
        onClick={() => {
          setNames(splitParty(name));
          setErr("");
          setEditing(true);
        }}
      >
        change who you&apos;re paying for
      </button>
    );
  }

  return (
    <form
      className="party-edit"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!filled.length) return;
        setBusy(true);
        setErr("");
        try {
          await onSave(filled);
          setEditing(false);
        } catch (e) {
          setErr(e instanceof Error ? e.message : "couldn't save that.");
        }
        setBusy(false);
      }}
    >
      <PartyNames idPrefix="pe" names={names} onChange={setNames} />
      {err && <p className="warn" role="alert">{err}</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn-sm btn-dark" type="submit" disabled={busy || !filled.length}>{busy ? "saving…" : "save"}</button>
        <button className="btn-sm" type="button" onClick={() => setEditing(false)}>cancel</button>
      </div>
    </form>
  );
}
