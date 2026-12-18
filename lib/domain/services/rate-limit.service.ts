import { headers } from "next/headers";
import {
  COOLDOWN,
  RATE_LIMITS,
  type RateLimitName,
  type RateLimitResult,
  type RateLimitRule,
} from "@/lib/entities/rate-limit.type";
import { hitRateLimit } from "../usecases/rate_limit/hit_rate_limit.usecase";
import { pauseSubject } from "../usecases/rate_limit/pause_subject.usecase";
import { clientIpFrom } from "./flood-shield.service";

function limited(retryAfterMs: number, error: string): RateLimitResult {
  return { ok: false, code: "RATE_LIMITED", retryAfterMs, error };
}

/**
 * Count a request by `subject` (a user id, an IP, an email) against a named limit. Call it
 * in an action right after Authorization, before the work; return the result as-is when
 * it isn't ok.
 *
 * A subject that keeps going over write limits is paused on every action for a while
 * (COOLDOWN): one strike per limit window, so a single burst counts once.
 */
export async function checkRateLimit(name: RateLimitName, subject: string): Promise<RateLimitResult> {
  const rule: RateLimitRule = RATE_LIMITS[name];
  const pauseKey = `app:PAUSE:${subject}`;
  const { count, retryAfterMs, pausedMs } = await hitRateLimit(`app:${name}:${subject}`, rule, pauseKey);

  if (pausedMs > 0) {
    const minutes = Math.max(1, Math.ceil(pausedMs / 60_000));
    return limited(pausedMs, `Too many requests. You're paused for ${minutes} min.`);
  }
  if (count <= rule.max) return { ok: true };

  if (rule.strike && count === rule.max + 1) {
    const strikes = await hitRateLimit(`app:STRIKES:${subject}`, COOLDOWN.STRIKES);
    if (strikes.count >= COOLDOWN.STRIKES.max) {
      await pauseSubject(pauseKey, COOLDOWN.PAUSE_MS);
      return limited(COOLDOWN.PAUSE_MS, `Too many requests. You're paused for ${COOLDOWN.PAUSE_MS / 60_000} min.`);
    }
  }

  const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return limited(retryAfterMs, `Too many requests. Try again in ${seconds} s.`);
}

/** The caller's IP for per-IP limits (see `clientIpFrom`). */
export async function getClientIp(): Promise<string> {
  return clientIpFrom(await headers());
}
