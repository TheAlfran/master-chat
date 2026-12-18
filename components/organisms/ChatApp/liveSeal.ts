"use client";

import type { SealedLiveQuery } from "@neon/realtime/client";
import type { LiveKind, LiveSeal } from "@/lib/entities/chat.type";

/** A sealed query ready for this browser, plus Neon's clock minus this browser's (ms). */
export type ClientSeal<Row> = {
  query: SealedLiveQuery<Row>;
  skewMs: number;
};

/**
 * Seal (or renew) one live query for a group via `/api/chat/live`. Resolves to null when the
 * server has no Realtime config; throws on failure (useLiveQuery retries renewals itself).
 *
 * `expiresAt` is on Neon's clock, but renewals are scheduled on this browser's clock, which
 * may be off by minutes: convert it, or the query expires before it is renewed. `skewMs` is
 * kept for comparing other Neon timestamps (typing rows) with this browser's clock.
 */
export async function fetchLiveSeal<Row>(groupId: string, kind: LiveKind): Promise<ClientSeal<Row> | null> {
  const sentAt = Date.now();
  const response = await fetch("/api/chat/live", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ groupId, kind }),
  });
  if (!response.ok) throw new Error(`Couldn't open live updates (${response.status}).`);

  const seal = (await response.json()) as LiveSeal<Row> | { sealedQuery: null };
  if (!seal.sealedQuery) return null;

  const { sealedQuery, now } = seal as LiveSeal<Row>;
  const skewMs = Math.round(now - (sentAt + Date.now()) / 2);
  return { query: { ...sealedQuery, expiresAt: Math.round(sealedQuery.expiresAt - skewMs) }, skewMs };
}

/** For useLiveQuery's `refreshQuery`: same query, renewed. */
export async function renewLiveQuery<Row>(groupId: string, kind: LiveKind): Promise<SealedLiveQuery<Row>> {
  const seal = await fetchLiveSeal<Row>(groupId, kind);
  if (!seal) throw new Error("Live updates are not configured.");
  return seal.query;
}

/** Start (refresh) or stop this user's typing indicator. Fire-and-forget; survives page unload. */
export function postTyping(groupId: string, typing: boolean) {
  void fetch("/api/chat/typing", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ groupId, typing }),
  }).catch(() => {});
}
