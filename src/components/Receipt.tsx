"use client";
/* eslint-disable @next/next/no-img-element -- private, same-origin receipt photo; next/image adds nothing here */
import { useEffect, useState } from "react";

/** Full-screen receipt viewer with zoom. */
export function ReceiptOverlay({ url, onClose }: { url: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className={"ov" + (zoom ? " z" : "")} role="dialog" aria-modal="true" aria-label="receipt photo">
      <div className="ov-bar">
        <button className="btn-sm" onClick={() => setZoom(!zoom)}>{zoom ? "zoom out" : "zoom in"}</button>
        <button className="btn-sm" onClick={onClose} autoFocus>close ✕</button>
      </div>
      <div className="ov-win">
        <img src={url} alt="receipt photo" />
      </div>
    </div>
  );
}

/**
 * Receipt pinned to the top while checking items (setup step 3).
 * Preview open by default; tap the bar to hide/show it. The bar (with "hide") stays visible while open.
 */
export function ReceiptPanel({ url, compact = false }: { url: string; compact?: boolean }) {
  const [open, setOpen] = useState(true);
  const [full, setFull] = useState(false);
  return (
    <div className={"rcpt" + (open ? " is-open" : "") + (compact ? " is-compact" : "")}>
      <button className="rcpt-bar" aria-expanded={open} aria-controls="rcpt-preview" onClick={() => setOpen(!open)}>
        <b>🧾 receipt</b>
        <span className="rcpt-toggle">{open ? "hide" : "tap to view"}</span>
      </button>
      {open && (
        <div className="rcpt-preview" id="rcpt-preview">
          <div className="rcpt-win">
            <img src={url} alt="receipt photo" onClick={() => setFull(true)} />
          </div>
          <button className="btn-sm rcpt-full" onClick={() => setFull(true)}>⤢ full screen</button>
        </div>
      )}
      {full && <ReceiptOverlay url={url} onClose={() => setFull(false)} />}
    </div>
  );
}
