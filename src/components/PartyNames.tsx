"use client";
import { useEffect, useRef, useState } from "react";
import { LIMITS } from "@/lib/types";

/** Split a stored party name back into lines: "grace + cedrik" -> ["grace", "cedrik"]. */
export const splitParty = (name: string) => name.split(/\s+\+\s+/).filter(Boolean);

/**
 * One name per person: "your name", then "+ add someone you're paying for" for each extra person.
 * Saved as "grace + cedrik" with a headcount of 2.
 */
export function PartyNames({
  names,
  onChange,
  firstLabel = "your name",
  idPrefix,
}: {
  names: string[];
  onChange: (names: string[]) => void;
  firstLabel?: string;
  idPrefix: string;
}) {
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (focusIdx !== null) refs.current[focusIdx]?.focus();
  }, [focusIdx]);

  const set = (i: number, v: string) => onChange(names.map((n, j) => (j === i ? v : n)));
  const remove = (i: number) => {
    onChange(names.filter((_, j) => j !== i));
    setFocusIdx(Math.max(0, i - 1));
  };
  const canAdd = names.length < LIMITS.maxHeadcount && names[names.length - 1]?.trim() !== "";

  return (
    <div className="party-names">
      {names.map((n, i) => (
        <div className="party-line" key={i}>
          <label className="lbl" htmlFor={`${idPrefix}-${i}`}>
            {i === 0 ? firstLabel : `person ${i + 1}`}
          </label>
          <div className="party-input">
            <input
              id={`${idPrefix}-${i}`}
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={n}
              placeholder={i === 0 ? "e.g. grace" : "e.g. cedrik"}
              autoComplete={i === 0 ? "given-name" : "off"}
              maxLength={LIMITS.singleName}
              onChange={(e) => set(i, e.target.value)}
            />
            {i > 0 && (
              <button type="button" className="btn-x" aria-label={`remove ${n || `person ${i + 1}`}`} onClick={() => remove(i)}>
                ×
              </button>
            )}
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn-sm"
        style={{ marginTop: 10 }}
        disabled={!canAdd}
        onClick={() => {
          onChange([...names, ""]);
          setFocusIdx(names.length);
        }}
      >
        + add someone you&apos;re paying for
      </button>
    </div>
  );
}
