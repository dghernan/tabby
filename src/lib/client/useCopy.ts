"use client";
import { useCallback, useRef, useState } from "react";

/** copy(text, key) → `copied` is that key for 2s ("ok") or "fail" if the browser blocked it. */
export function useCopy() {
  const [copied, setCopied] = useState<{ key: string; ok: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = useCallback(async (text: string, key: string) => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    setCopied({ key, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2000);
  }, []);
  const label = (key: string, normal: string) =>
    copied?.key === key ? (copied.ok ? "copied ✓" : "copy blocked") : normal;
  return { copy, label };
}
