"use client";
import Link from "next/link";
import { useSavedBillIds } from "@/lib/client/session";
import { TabsIcon } from "./icons";
import { LogoMark } from "./Logo";

// Top bar for the app screens: the "t" mark (to the homepage) and an icon to every tab this device has
// started or joined, with a count. The icon only shows once there is at least one tab.
export function AppHeader({ showTabs = true }: { showTabs?: boolean }) {
  const saved = useSavedBillIds();
  const count = saved ? saved.split(",").length : 0;
  return (
    <header className="topbar">
      <LogoMark />
      {showTabs && count > 0 && (
        <Link href="/tabs" className="tabs-btn" aria-label={`your tabs (${count})`}>
          <TabsIcon />
          <span className="tabs-count" aria-hidden="true">{count}</span>
        </Link>
      )}
    </header>
  );
}
