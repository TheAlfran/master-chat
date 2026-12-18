import { createRealtime, type RawSqlQuery } from "@neon/realtime/server";
import { sql } from "drizzle-orm";
import { database } from "@/database";
import type { LiveSeal } from "@/lib/entities/chat.type";

/** Re-measure this server's clock drift against Postgres this often. */
const DRIFT_TTL_MS = 10 * 60_000;
/** Ignore drift smaller than this: sealed queries live 60 s. */
const DRIFT_MIN_MS = 2_000;

let drift: { offsetMs: number; measuredAt: number } | undefined;
let realtime: { offsetMs: number; server: ReturnType<typeof createRealtime> } | undefined;

/** True when Neon Realtime is configured; otherwise the chat falls back to polling. */
export function isRealtimeConfigured(): boolean {
  return Boolean(process.env.NEON_REALTIME_URL && process.env.NEON_REALTIME_SECRET && process.env.DATABASE_URL);
}

/**
 * Milliseconds to add to this machine's clock to get Neon's. A sealed query is valid for
 * 60 s from the clock it was sealed with, so a machine a minute slow (a dev PC with an
 * unsynced clock) would hand out queries that are already expired.
 */
async function getClockOffset(): Promise<number> {
  const now = Date.now();
  if (drift && now - drift.measuredAt < DRIFT_TTL_MS) return drift.offsetMs;

  const before = Date.now();
  const result = await database.execute<{ now_ms: number }>(
    sql`SELECT (extract(epoch FROM clock_timestamp()) * 1000)::float8 AS now_ms`,
  );
  const after = Date.now();
  const offset = Number(result.rows[0].now_ms) - (before + after) / 2;

  drift = { offsetMs: Math.abs(offset) < DRIFT_MIN_MS ? 0 : Math.round(offset), measuredAt: after };
  return drift.offsetMs;
}

/**
 * The SDK has no clock option: its issuer captures `Date.now` when the server is created.
 * Swap in a corrected clock for that one synchronous call, so only the issuer sees it.
 */
function getRealtime(offsetMs: number) {
  if (realtime?.offsetMs === offsetMs) return realtime.server;

  const systemNow = Date.now;
  if (offsetMs !== 0) Date.now = () => systemNow() + offsetMs;
  try {
    const server = createRealtime({
      secret: process.env.NEON_REALTIME_SECRET!,
      db: new URL(process.env.DATABASE_URL!).pathname.slice(1),
      debugMode: process.env.NODE_ENV === "development",
    });
    realtime = { offsetMs, server };
    return server;
  } finally {
    Date.now = systemNow;
  }
}

/**
 * Seal a live query into a short-lived (≈60 s) capability the browser can subscribe to
 * but can't read or change. Returns Neon's current time too, so the browser can convert
 * `expiresAt` to its own clock and renew on time.
 */
export async function sealLiveQuery<Row>(query: RawSqlQuery<Row>): Promise<LiveSeal<Row>> {
  const offsetMs = await getClockOffset();
  const sealedQuery = await getRealtime(offsetMs).seal({ query });
  return { sealedQuery, now: Date.now() + offsetMs };
}
