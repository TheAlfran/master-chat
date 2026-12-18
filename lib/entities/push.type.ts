/** Browser PushSubscription.toJSON() shape. */
export type PushSubscriptionInput = {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag?: string;
};

export type PushResult = { ok: true } | { ok: false; error: string; code?: "RATE_LIMITED" };
