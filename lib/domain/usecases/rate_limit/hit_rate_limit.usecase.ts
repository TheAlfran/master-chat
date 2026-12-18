import { sql } from "drizzle-orm";
import { database } from "@/database";
import type { RateLimitRule } from "@/lib/entities/rate-limit.type";

/**
 * Count one request against `key` and return the count in the current window, plus how
 * long the subject's pause (`pauseKey`, set by `pauseSubject`) still runs, in the same
 * round trip.
 *
 * One atomic upsert, so concurrent requests (and separate Vercel instances) can't race
 * past the limit. Time comes from Postgres, not this server, so a skewed clock can't
 * stretch or shrink the window. `last_request` holds the window's start for app keys,
 * and the pause's end for pause keys.
 */
export async function hitRateLimit(
  key: string,
  rule: RateLimitRule,
  pauseKey?: string,
): Promise<{ count: number; retryAfterMs: number; pausedMs: number }> {
  const result = await database.execute<{ count: number; window_start: string; now_ms: string; paused_until: string | null }>(sql`
    WITH now_ms AS (SELECT (extract(epoch FROM clock_timestamp()) * 1000)::bigint AS ms)
    INSERT INTO rate_limit (id, key, count, last_request)
    SELECT gen_random_uuid()::text, ${key}, 1, now_ms.ms FROM now_ms
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit.last_request > excluded.last_request - ${rule.windowMs}
                   THEN rate_limit.count + 1 ELSE 1 END,
      last_request = CASE WHEN rate_limit.last_request > excluded.last_request - ${rule.windowMs}
                          THEN rate_limit.last_request ELSE excluded.last_request END
    RETURNING count, last_request AS window_start, (SELECT ms FROM now_ms) AS now_ms,
      (SELECT last_request FROM rate_limit WHERE key = ${pauseKey ?? null}) AS paused_until
  `);

  const row = result.rows[0];
  const now = Number(row.now_ms);
  const retryAfterMs = Math.max(0, Number(row.window_start) + rule.windowMs - now);
  const pausedMs = row.paused_until === null ? 0 : Math.max(0, Number(row.paused_until) - now);
  return { count: Number(row.count), retryAfterMs, pausedMs };
}
