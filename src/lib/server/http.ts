import "server-only";

export const ok = <T,>(data: T, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export const fail = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const isCents = (v: unknown, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

/** An amount in cents, or null meaning "use the default". */
export const isCentsOrNull = (v: unknown, max: number): v is number | null => v === null || isCents(v, max);

/** Whole number in [min, max], or null. */
export const intIn = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null;

/** A party from one-name-per-line input: ["grace", "cedrik"] -> { name: "grace + cedrik", headcount: 2 }. */
export function partyFromNames(v: unknown, maxPeople: number, maxEach: number, maxTotal: number) {
  if (!Array.isArray(v)) return null;
  const names = v.map((n) => str(n, maxEach)).filter(Boolean);
  if (!names.length || names.length > maxPeople) return null;
  const name = names.join(" + ").slice(0, maxTotal);
  return { name, headcount: names.length };
}
