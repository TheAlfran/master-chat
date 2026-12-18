"use client";

import { createRealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
// @neon/realtime-react has no "use client" directive: import it only from client modules.
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import type { LiveKind } from "@/lib/entities/chat.type";
import { renewLiveQuery } from "./liveSeal";

/** How long a subscription may take to go live before `onError` (fall back to polling). */
const LIVE_TIMEOUT_MS = 10_000;

/** One Realtime client for the page; without a URL the chat polls instead. */
export function RealtimeRoot({ url, children }: { url: string | null; children: ReactNode }) {
  // Creating the client doesn't connect: it connects on the first subscribe.
  const [client] = useState(() => (url ? createRealtimeClient({ url }) : null));
  if (!client) return children;
  return <RealtimeProvider client={client}>{children}</RealtimeProvider>;
}

type LiveQueryProps<Row> = {
  groupId: string;
  kind: LiveKind;
  query: SealedLiveQuery<Row>;
  onRows: (groupId: string, rows: readonly Row[]) => void;
  /** Called when the subscription errors or isn't live within 10 s. Omit to ignore failures. */
  onError?: (groupId: string) => void;
};

/**
 * Subscribes to one live query of a group and reports each new result. Renders nothing.
 * Key it on `query.queryFingerprint` so switching groups starts a fresh subscription.
 */
export function LiveQuery<Row>({ groupId, kind, query, onRows, onError }: LiveQueryProps<Row>) {
  // Keep the first sealed query: a new object restarts the subscription. Renewals go through refreshQuery.
  const [initialQuery] = useState(query);
  const refreshQuery = useCallback(() => renewLiveQuery<Row>(groupId, kind), [groupId, kind]);
  const { data, status } = useLiveQuery(initialQuery, { refreshQuery });

  useEffect(() => {
    if (data) onRows(groupId, data);
  }, [data, groupId, onRows]);

  // An error is final. A subscription that never goes live (blocked network, say) only
  // cycles connecting ↔ stale: give up after a while.
  const failed = status === "error";
  const live = status === "live";
  useEffect(() => {
    if (!onError || live) return;
    if (failed) {
      onError(groupId);
      return;
    }
    const timer = window.setTimeout(() => onError(groupId), LIVE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [failed, live, groupId, onError]);

  return null;
}
