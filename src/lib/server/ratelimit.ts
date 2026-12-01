import "server-only";
import { db } from "./db";

/** Fixed-window counter. Returns true if this hit is within `limit` for the window. */
export async function allow(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const rows = (await db()`
    INSERT INTO rate_limits (key, window_start, count) VALUES (${key}, now(), 1)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds})
                   THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds})
                   THEN now() ELSE rate_limits.window_start END
    RETURNING count`) as { count: number }[];
  return rows[0].count <= limit;
}
