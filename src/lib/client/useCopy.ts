"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const SHOW_MS = 3000;

/**
 * Copy-to-clipboard with button feedback.
 * copy(text, key) → for ~3s, `label(key, normal)` reads "copied ✓" (or "copy blocked")
 * and `btnClass(key)` adds "is-copied"/"is-blocked" so the button visibly changes state.
 */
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
    timer.current = setTimeout(() => setCopied(null), SHOW_MS);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const label = (key: string, normal: string) =>
    copied?.key === key ? (copied.ok ? "copied ✓" : "copy blocked") : normal;
  const btnClass = (key: string) => (copied?.key === key ? (copied.ok ? " is-copied" : " is-blocked") : "");
  /** "copied" | "blocked" while the feedback shows for this key, else null. */
  const status = (key: string) => (copied?.key === key ? (copied.ok ? "copied" : "blocked") : null);
  return { copy, label, btnClass, status };
}
