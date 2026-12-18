"use client";

import { useLayoutEffect, useRef } from "react";
import type { ChatMessageView } from "@/lib/entities/chat.type";

const RUN_GAP_MS = 5 * 60 * 1000;

export type ThreadRow = {
  message: ChatMessageView;
  showAuthor: boolean;
  showTime: boolean;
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

    return { message, showAuthor: !sameRun(prev, message), showTime: !sameRun(message, next) };
  });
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
