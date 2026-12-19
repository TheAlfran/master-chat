"use client";

import { useLayoutEffect, useRef } from "react";
import type { ChatMessageView, ReadRow, SeenUser } from "@/lib/entities/chat.type";

const RUN_GAP_MS = 5 * 60 * 1000;

export type ThreadRow = {
  message: ChatMessageView;
  showAuthor: boolean;
  lastInRun: boolean;
};

/** Groups consecutive messages from one author (within 5 min) into a visual run. */
export function toThreadRows(messages: ChatMessageView[]): ThreadRow[] {
  return messages.map((message, index) => {
    const prev = messages[index - 1];
    const next = messages[index + 1];
    const sameRun = (a?: ChatMessageView, b?: ChatMessageView) =>
      Boolean(a && b) &&
      a!.author.id === b!.author.id &&
      Math.abs(new Date(a!.createdAt).getTime() - new Date(b!.createdAt).getTime()) < RUN_GAP_MS;

    return { message, showAuthor: !sameRun(prev, message), lastInRun: !sameRun(message, next) };
  });
}

/**
 * Read receipts per message id: each reader sits under the newest loaded message they have
 * seen (like Messenger), not under every one. None when that message is their own: replying
 * already says they saw it.
 */
export function seenByMessage(messages: ChatMessageView[], reads: readonly ReadRow[] | undefined): Map<string, SeenUser[]> {
  const seen = new Map<string, SeenUser[]>();
  for (const read of reads ?? []) {
    if (!read.last_read_at) continue;
    const readAt = new Date(read.last_read_at).getTime();
    // Messages are oldest first: walk back to the newest one at or before the receipt.
    let index = messages.length - 1;
    while (index >= 0 && new Date(messages[index].createdAt).getTime() > readAt) index--;
    const message = messages[index];
    if (!message || message.author.id === read.user_id) continue;
    seen.set(message.id, [...(seen.get(message.id) ?? []), { id: read.user_id, name: read.user_name }]);
  }
  for (const users of seen.values()) users.sort((a, b) => a.name.localeCompare(b.name));
  return seen;
}

/** Status under your newest message until someone sees it: delivered once it reached anyone's app. */
export function deliveryStatus(message: ChatMessageView, reads: readonly ReadRow[] | undefined): "sent" | "delivered" {
  const at = new Date(message.createdAt).getTime();
  const delivered = (reads ?? []).some(
    (read) => read.last_delivered_at && new Date(read.last_delivered_at).getTime() >= at,
  );
  return delivered ? "delivered" : "sent";
}

/** How close to the top (px) the reader gets before the next older page loads. */
const LOAD_OLDER_PX = 300;

/**
 * Keeps the list pinned to the newest message unless the reader scrolled up, asks for older
 * messages near the top, and keeps the view still when they are added above.
 */
export function useStickToBottom(messages: ChatMessageView[] | undefined, onReachTop?: () => void) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  // Distance from the bottom at the last scroll: restored after older messages are prepended.
  const fromBottomRef = useRef(0);
  const firstIdRef = useRef<string | undefined>(undefined);
  const count = messages?.length ?? 0;
  const firstId = messages?.[0]?.id;

  useLayoutEffect(() => {
    const element = containerRef.current;
    const prepended = firstIdRef.current !== undefined && firstId !== firstIdRef.current;
    firstIdRef.current = firstId;
    if (!element) return;
    if (pinnedRef.current) element.scrollTop = element.scrollHeight;
    else if (prepended) element.scrollTop = element.scrollHeight - fromBottomRef.current;
  }, [count, firstId]);

  function onScroll() {
    const element = containerRef.current;
    if (!element) return;
    fromBottomRef.current = element.scrollHeight - element.scrollTop;
    pinnedRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
    // shortcut: loads only on scroll, so a first page shorter than the screen never asks for more; fine at 30 per page.
    if (element.scrollTop < LOAD_OLDER_PX) onReachTop?.();
  }

  return { containerRef, onScroll };
}
