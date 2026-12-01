import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** URL-safe random id. 16 bytes = 128 bits, so bill links can't be guessed. */
export const newId = (bytes = 16) => randomBytes(bytes).toString("base64url");

export const newToken = () => randomBytes(24).toString("base64url");

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function tokenMatches(token: string | null | undefined, hash: string | null | undefined): boolean {
  if (!token || !hash) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
