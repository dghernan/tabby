"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useSavedBillIds } from "@/lib/client/session";
import { Logo } from "./Logo";

// Top bar for the app screens: the logo (to the homepage), anything screen-specific, and a way to every
// tab this device has started or joined. The tabs link only shows once there is at least one.
// `compact` shortens the link to "tabs (n)" so it fits beside the name chip on a phone.
export function AppHeader({ children, showTabs = true, compact = false }: { children?: ReactNode; showTabs?: boolean; compact?: boolean }) {
  const saved = useSavedBillIds();
  const count = saved ? saved.split(",").length : 0;
  return (
    <header className="topbar">
      <Logo />
      <div className="topbar-right">
        {children}
        {showTabs && count > 0 && (
          <Link href="/tabs" className="topbar-link" aria-label={`your tabs (${count})`}>
            {compact ? "tabs" : "your tabs"} ({count})
          </Link>
        )}
      </div>
    </header>
  );
}
