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

/** Receipt pinned to the top while checking items (setup step 3). */
export function ReceiptPanel({ url }: { url: string }) {
  const [hidden, setHidden] = useState(false);
  const [full, setFull] = useState(false);
  return (
    <div className="rcpt">
      <div className="row between">
        <b>🧾 receipt</b>
        <div className="row">
          <button className="btn-sm" onClick={() => setFull(true)}>full screen</button>
          <button className="btn-sm" onClick={() => setHidden(!hidden)} aria-expanded={!hidden}>{hidden ? "show" : "hide"}</button>
        </div>
      </div>
      {!hidden && (
        <div className="rcpt-win">
          <img src={url} alt="receipt photo" onClick={() => setFull(true)} />
        </div>
      )}
      {full && <ReceiptOverlay url={url} onClose={() => setFull(false)} />}
    </div>
  );
}
