/** A fixed window: at most `max` requests per `windowMs`, per user. */
export type RateLimitRule = {
  max: number;
  windowMs: number;
  /** Going over this limit counts as a strike toward a cooldown (see COOLDOWN). Writes only. */
  strike?: boolean;
};

/**
 * Sign-in/sign-up (per IP, and per email for sign-in) and per-user chat limits. Normal use stays far below them: polling is 20/min per tab,
 * live-query renewals about 1/min, and a fast typist sends a few messages per 10 s.
 */
export const RATE_LIMITS = {
  SIGN_IN_IP: { max: 10, windowMs: 60_000, strike: true },
  // No strikes per email: anyone could get a victim's email paused.
  SIGN_IN_EMAIL: { max: 5, windowMs: 5 * 60_000 },
  SIGN_UP_IP: { max: 5, windowMs: 10 * 60_000, strike: true },
  SEND_MESSAGE: { max: 10, windowMs: 10_000, strike: true },
  EDIT_MESSAGE: { max: 20, windowMs: 60_000, strike: true },
  UNSEND_MESSAGE: { max: 20, windowMs: 60_000, strike: true },
  MESSAGE_HISTORY: { max: 30, windowMs: 60_000 },
  LIST_MEMBERS: { max: 30, windowMs: 60_000 },
  SEARCH_MESSAGES: { max: 30, windowMs: 60_000 },
  REACT: { max: 30, windowMs: 60_000, strike: true },
  TYPING: { max: 40, windowMs: 60_000 },
  /** Marking a chat read, and reading receipts while polling (every 3 s). */
  READ_RECEIPTS: { max: 60, windowMs: 60_000 },
  CREATE_GROUP: { max: 10, windowMs: 60 * 60_000, strike: true },
  MEMBERSHIP: { max: 20, windowMs: 60_000, strike: true },
  /** Archive / mute changes. */
  GROUP_SETTINGS: { max: 30, windowMs: 60_000, strike: true },
  LIST_GROUPS: { max: 30, windowMs: 60_000 },
  LIST_CONTACTS: { max: 30, windowMs: 60_000 },
  LIST_MESSAGES: { max: 60, windowMs: 60_000 },
  /** Older pages on scroll up. */
  OLDER_MESSAGES: { max: 30, windowMs: 60_000 },
  /** Seals and renewals for both live queries (messages + typing) of the open group. */
  LIVE_QUERIES: { max: 60, windowMs: 60_000 },
  PUSH_SUBSCRIPTION: { max: 10, windowMs: 60_000, strike: true },
} as const satisfies Record<string, RateLimitRule>;

/**
 * Repeat offenders: going over a write limit (`strike: true`) counts one strike per window.
 * `STRIKES.max` strikes within `STRIKES.windowMs` pause the user (or IP) for `PAUSE_MS`
 * on every rate-limited action, reads included.
 */
export const COOLDOWN = {
  STRIKES: { max: 5, windowMs: 15 * 60_000 },
  PAUSE_MS: 15 * 60_000,
} as const;

/** Messages identical to one the same user sent to the same group this recently are refused. */
export const DUPLICATE_MESSAGE_WINDOW_SECONDS = 30;

export type RateLimitName = keyof typeof RATE_LIMITS;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; error: string; code: "RATE_LIMITED"; retryAfterMs: number };
