/**
 * First layer against floods: a per-IP counter in memory, checked in `proxy.ts` before the
 * session lookup, so a flood is turned away without touching the database.
 *
 * Memory is per server instance (on Vercel, per function instance), so this catches bursts
 * from one IP, not a distributed attack: that is the job of Vercel's platform DDoS
 * mitigation and Firewall. The database-backed limits in `rate-limit.service.ts` stay the
 * exact, cross-instance layer behind it.
 */

/** Per IP, per 10 s window. Normal use is far below: polling, typing and sends total ~2/s. */
export const FLOOD_LIMITS = {
  WINDOW_MS: 10_000,
  MAX_REQUESTS: 150,
  /** POST/PUT/PATCH/DELETE: server actions and API calls. */
  MAX_WRITES: 60,
  /** An IP over either limit is refused for this long. */
  BLOCK_MS: 60_000,
  /** Bodies above this are refused (messages are at most 2000 characters). */
  MAX_BODY_BYTES: 64 * 1024,
} as const;

const MAX_TRACKED_IPS = 10_000;

type Entry = { windowStart: number; requests: number; writes: number; blockedUntil: number };
const entries = new Map<string, Entry>();

/** Drops idle entries; if the map is still full (many IPs at once), starts over. */
function sweep(now: number) {
  for (const [ip, entry] of entries) {
    if (entry.blockedUntil <= now && now - entry.windowStart >= FLOOD_LIMITS.WINDOW_MS) entries.delete(ip);
  }
  if (entries.size >= MAX_TRACKED_IPS) entries.clear();
}

/** Count one request from `ip`. Returns 0 when allowed, else how long it is blocked (ms). */
export function checkFlood(ip: string, isWrite: boolean, now = Date.now()): number {
  let entry = entries.get(ip);
  if (entry && entry.blockedUntil > now) return entry.blockedUntil - now;

  if (!entry || now - entry.windowStart >= FLOOD_LIMITS.WINDOW_MS) {
    if (!entry && entries.size >= MAX_TRACKED_IPS) sweep(now);
    entry = { windowStart: now, requests: 0, writes: 0, blockedUntil: 0 };
    entries.set(ip, entry);
  }

  entry.requests += 1;
  if (isWrite) entry.writes += 1;
  if (entry.requests > FLOOD_LIMITS.MAX_REQUESTS || entry.writes > FLOOD_LIMITS.MAX_WRITES) {
    entry.blockedUntil = now + FLOOD_LIMITS.BLOCK_MS;
    return FLOOD_LIMITS.BLOCK_MS;
  }
  return 0;
}

/**
 * The caller's IP. Vercel sets `x-real-ip` and `x-forwarded-for` itself; elsewhere, put the
 * app behind a proxy that overwrites them, or clients can choose their own.
 */
export function clientIpFrom(requestHeaders: Headers): string {
  return (
    requestHeaders.get("x-real-ip") ??
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
