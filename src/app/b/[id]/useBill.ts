"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/client/session";
import type { BillView } from "@/lib/types";

const POLL_MS = 2500;

/**
 * Loads the bill and (optionally) polls it every few seconds.
 * - Never lets an older version overwrite a newer one.
 * - While a mutation is in flight, poll results are ignored so optimistic updates don't flicker back.
 */
export function useBill(id: string, poll: boolean) {
  const [bill, setBillState] = useState<BillView | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const inFlight = useRef(0);

  const setBill = useCallback((next: BillView) => {
    setBillState((prev) => (prev && prev.version > next.version ? prev : next));
  }, []);

  const load = useCallback(
    (isCurrent: () => boolean = () => true) =>
      api<BillView>(null, `/api/bills/${id}`).then(
        (b) => {
          if (!isCurrent() || inFlight.current) return;
          setBill(b);
          setError(null);
        },
        (e) => {
          if (!isCurrent()) return;
          setError(e instanceof ApiError ? { status: e.status, message: e.message } : { status: 0, message: "couldn't load" });
        },
      ),
    [id, setBill],
  );

  useEffect(() => {
    let alive = true;
    void load(() => alive);
    return () => {
      alive = false;
    };
  }, [load]);

  useEffect(() => {
    if (!poll) return;
    const t = setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    const onVisible = () => !document.hidden && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll, load]);

  /** Show `optimistic` immediately, then apply the server's answer. On failure, reload and rethrow. */
  const mutate = useCallback(
    async (request: () => Promise<BillView>, optimistic?: (b: BillView) => BillView) => {
      inFlight.current++;
      if (optimistic) setBillState((prev) => (prev ? optimistic(prev) : prev));
      try {
        const next = await request();
        inFlight.current--;
        setBill(next);
        return next;
      } catch (e) {
        inFlight.current--;
        void load();
        throw e;
      }
    },
    [load, setBill],
  );

  return { bill, setBill, error, mutate };
}
