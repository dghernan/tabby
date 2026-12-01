"use client";
import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons";
import { PartyNames, splitParty } from "@/components/PartyNames";

// "Who are you paying for?" sheet, opened from the "claiming for" line above the settle button.
export function PartySheet({
  name,
  addLine,
  onSave,
  onClose,
}: {
  name: string;
  /** Open with a blank line for a new person, focused and ready to type. */
  addLine: boolean;
  onSave: (names: string[]) => Promise<void>;
  onClose: () => void;
}) {
  const [names, setNames] = useState<string[]>(() => (addLine ? [...splitParty(name), ""] : splitParty(name)));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const filled = names.map((n) => n.trim()).filter(Boolean);

  useEffect(() => {
    document.getElementById(`ps-${addLine ? splitParty(name).length : 0}`)?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [addLine, name, onClose]);

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="party-title"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!filled.length) return;
          setBusy(true);
          setErr("");
          try {
            await onSave(filled);
            onClose();
          } catch (e) {
            setErr(e instanceof Error ? e.message : "couldn't save that.");
            setBusy(false);
          }
        }}
      >
        <div className="row between" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
          <h2 id="party-title" className="sheet-title" style={{ fontSize: 34, flex: 1 }}>Who are you paying for?</h2>
          <button type="button" className="sheet-close" aria-label="close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <p className="sub" style={{ margin: 0 }}>add anyone whose items you&apos;re claiming, like a partner. one name per person.</p>
        <PartyNames idPrefix="ps" names={names} onChange={setNames} />
        {err && <p className="warn" role="alert">{err}</p>}
        <button className="btn-dark btn-big" type="submit" disabled={busy || !filled.length}>
          <span>{busy ? "saving…" : "save"}</span>
          <span aria-hidden="true">→</span>
        </button>
      </form>
    </div>
  );
}
