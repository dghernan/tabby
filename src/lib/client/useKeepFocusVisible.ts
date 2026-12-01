"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Mobile editing helper for a form area (e.g. the review step's item list).
 * - `editing` is true while a field inside the area has focus (so pinned UI can step aside).
 * - Keeps the focused field visible above the bottom of the visual viewport (i.e. the on-screen keyboard).
 */
export function useKeepFocusVisible() {
  const [editing, setEditing] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reveal = useCallback((el: Element | null) => {
    if (!(el instanceof HTMLElement)) return;
    const vv = window.visualViewport;
    const viewTop = vv ? vv.offsetTop : 0;
    const viewBottom = viewTop + (vv ? vv.height : window.innerHeight);
    const top = viewTop + 10;
    const bottom = viewBottom - 12;
    const r = (el.closest(".irow, .tot") ?? el).getBoundingClientRect();
    if (r.top < top) window.scrollBy({ top: r.top - top });
    else if (r.bottom > bottom) window.scrollBy({ top: r.bottom - bottom });
  }, []);

  // While editing, re-check when the keyboard finishes opening (visual viewport resizes).
  useEffect(() => {
    if (!editing) return;
    const vv = window.visualViewport;
    const onResize = () => reveal(document.activeElement);
    vv?.addEventListener("resize", onResize);
    return () => vv?.removeEventListener("resize", onResize);
  }, [editing, reveal]);

  const onFocus = useCallback(
    (e: React.FocusEvent) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
      setEditing(true);
      requestAnimationFrame(() => reveal(target));
      setTimeout(() => document.activeElement === target && reveal(target), 350);
    },
    [reveal],
  );

  const onBlur = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget;
    if (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement) {
      if (e.currentTarget.contains(next)) return; // moving between fields in the same area
    }
    // Wait until the tap that caused the blur (e.g. "+ add item", "18%") has landed before the
    // pinned button reappears, so nothing changes under the finger mid-tap.
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => {
      const active = document.activeElement;
      if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) setEditing(false);
    }, 250);
  }, []);

  useEffect(() => () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
  }, []);

  return { editing, focusProps: { onFocus, onBlur } };
}
