"use client";

import { useEffect, useState } from "react";
import { listMembersAction, searchMessagesAction } from "@/lib/domain/actions/chat.actions";
import { CHAT_LIMITS, type ChatMessageView, type GroupMember } from "@/lib/entities/chat.type";

const SEARCH_DEBOUNCE_MS = 300;

/** Loads the member list (again when the member count changes). */
export function useGroupMembers(groupId: string, memberCount: number) {
  const [state, setState] = useState<{ key: string; members?: GroupMember[]; error?: string }>({ key: "" });
  const key = `${groupId}:${memberCount}`;

  useEffect(() => {
    let cancelled = false;
    void listMembersAction(groupId).then((result) => {
      if (cancelled) return;
      setState(result.ok ? { key, members: result.data } : { key, error: result.error });
    });
    return () => {
      cancelled = true;
    };
  }, [groupId, key]);

  // Keep showing the previous list while a refresh for the same group loads.
  const current = state.key.startsWith(`${groupId}:`) ? state : { key };
  return { members: current.members, error: current.error };
}

type SearchState = { query: string; results?: ChatMessageView[]; error?: string };

/** Search as you type (debounced); shorter than SEARCH_MIN shows nothing. */
export function useMessageSearch(groupId: string) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ query: "" });
  // A result the user clicked that is too old to be loaded in the thread.
  const [notLoadedId, setNotLoadedId] = useState<string | null>(null);
  const trimmed = query.trim();
  const active = trimmed.length >= CHAT_LIMITS.SEARCH_MIN;

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await searchMessagesAction(groupId, trimmed);
      if (cancelled) return;
      setState(result.ok ? { query: trimmed, results: result.data } : { query: trimmed, error: result.error });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [groupId, trimmed, active]);

  const fresh = active && state.query === trimmed;
  return {
    query,
    setQuery,
    notLoadedId,
    setNotLoadedId,
    active,
    loading: active && !fresh,
    results: fresh ? state.results : undefined,
    error: fresh ? state.error : undefined,
  };
}
