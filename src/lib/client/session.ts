"use client";
import { useSyncExternalStore } from "react";

// Per-device identity for one bill, kept in localStorage.
// hostToken: only on the payer's device. guestToken + personId: whoever this device joined as.
export type Creds = { hostToken?: string; guestToken?: string; personId?: string };

const key = (billId: string) => `tabby:${billId}`;
const EVENT = "tabby:creds";

export function getCreds(billId: string): Creds {
  try {
    return JSON.parse(localStorage.getItem(key(billId)) || "{}") as Creds;
  } catch {
    return {};
  }
}

/** Every bill this device has created or joined (has a host or guest token for), from localStorage. */
export function listSavedBills(): { id: string; creds: Creds }[] {
  const out: { id: string; creds: Creds }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith("tabby:")) continue;
      const creds = getCreds(k.slice(6));
      if (creds.hostToken || creds.personId) out.push({ id: k.slice(6), creds });
    }
  } catch {}
  return out;
}

/** Sorted, comma-joined ids of saved bills; null during server render. Stable string for useSyncExternalStore. */
export function useSavedBillIds(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => listSavedBills().map((b) => b.id).sort().join(","),
    () => null,
  );
}

export function saveCreds(billId: string, patch: Partial<Creds>) {
  try {
    localStorage.setItem(key(billId), JSON.stringify({ ...getCreds(billId), ...patch }));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

/** Forget a bill on this device: it was deleted, or no longer exists. */
export function forgetBill(billId: string) {
  try {
    localStorage.removeItem(key(billId));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** Raw creds JSON for this bill; null during server render. Parse with parseCreds. */
export function useCredsRaw(billId: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key(billId)) ?? "{}";
      } catch {
        return "{}";
      }
    },
    () => null,
  );
}

export function parseCreds(raw: string | null): Creds | null {
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as Creds;
  } catch {
    return {};
  }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** fetch wrapper: adds this device's tokens for the bill and turns errors into ApiError with friendly text. */
export async function api<T>(
  billId: string | null,
  path: string,
  init: { method?: string; json?: unknown; form?: FormData } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (billId) {
    const c = getCreds(billId);
    if (c.hostToken) headers["x-host-token"] = c.hostToken;
    if (c.guestToken) headers["x-guest-token"] = c.guestToken;
  }
  let body: BodyInit | undefined;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  } else if (init.form) {
    body = init.form;
  }
  let res: Response;
  try {
    res = await fetch(path, { method: init.method ?? (body ? "POST" : "GET"), headers, body, cache: "no-store" });
  } catch {
    throw new ApiError(0, "can't reach tabby. check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, (data && data.error) || "something went wrong. try again.");
  return data as T;
}

/** Short random id for new items (works on plain-http LAN testing, unlike randomUUID). */
export function rid(): string {
  const a = new Uint8Array(9);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_");
}
