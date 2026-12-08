"use client";
import { useEffect } from "react";

// Plays once, right after a guest settles up: a ring draws, fills, the check draws in, then it fades
// to reveal the settled screen. Reduced motion gets a short fade instead (globals.css).
export function SettleCelebration({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200); // in case animationend never fires (tab hidden, etc.)
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div
      className="celebrate"
      role="status"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && e.animationName === "cel-out") onDone();
      }}
    >
      <div className="cel-ring" aria-hidden="true">
        <span className="cel-fill" />
        <svg width="132" height="132" viewBox="0 0 132 132" fill="none">
          <circle className="cel-line" cx="66" cy="66" r="54" stroke="currentColor" strokeWidth="4" transform="rotate(-90 66 66)" />
          <path className="cel-tick" d="M44 68l15 15 30-32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 className="cel-title">You&apos;re settled up.</h2>
    </div>
  );
}
