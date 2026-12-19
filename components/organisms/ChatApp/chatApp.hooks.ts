"use client";

import type { SealedLiveQuery } from "@neon/realtime/client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createGroupAction,
  editMessageAction,
  archiveGroupAction,
  joinGroupAction,
  muteGroupAction,
  leaveGroupAction,
  listContactsAction,
  listGroupsAction,
  listMessagesAction,
  listReadsAction,
  markReadAction,
  listOlderMessagesAction,
  messageHistoryAction,
  sendMessageAction,
  reactMessageAction,
  unsendMessageAction,
} from "@/lib/domain/actions/chat.actions";
import {
  CHAT_LIMITS,
  type ChatGroupSummary,
  type Contact,
  type ChatMessageView,
  type LiveMessageRow,
  type MessageVersion,
  type MuteOption,
  type PendingMessage,
  type ReactionKey,
  type ReadRow,
  type TypingRow,
  type TypingUser,
  liveRowToMessage,
} from "@/lib/entities/chat.type";
import { fetchLiveSeal, postTyping } from "./liveSeal";

const MESSAGE_POLL_MS = 3000;
const GROUP_POLL_MS = 15000;

type UseChatAppOptions = {
  initialGroups: ChatGroupSummary[];
  initialGroupId: string | null;
  initialError: string | null;
  /** Neon Realtime is configured: subscribe to messages instead of polling them. */
  realtime: boolean;
};

/** The open group's live queries. Typing is optional: without it there's just no indicator. */
type GroupLive = {
  messages: SealedLiveQuery<LiveMessageRow>;
  typing: SealedLiveQuery<TypingRow> | null;
  /** Read receipts; optional like typing. */
  reads: SealedLiveQuery<ReadRow> | null;
  /** Neon's clock minus this browser's, for judging typing rows. */
  skewMs: number;
};

type HistoryState = {
  messageId: string;
  versions?: MessageVersion[];
  error?: string;
};

function setUrlGroup(groupId: string | null) {
  window.history.replaceState(null, "", groupId ? `/dashboard?group=${groupId}` : "/dashboard");
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

/**
 * Who is typing now. Rows stay in the table after someone stops, so anything older than
 * TYPING_TTL_MS (on Neon's clock, via `skewMs`) is hidden; re-checks every second.
 */
export function useTypingUsers(rows: readonly TypingRow[] | undefined, skewMs: number): TypingUser[] {
  const [users, setUsers] = useState<TypingUser[]>([]);

  useEffect(() => {
    function update() {
      const neonNow = Date.now() + skewMs;
      const next = (rows ?? [])
        .filter((row) => neonNow - new Date(row.updated_at).getTime() < CHAT_LIMITS.TYPING_TTL_MS)
        .map((row) => ({ id: row.user_id, name: row.user_name }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setUsers((prev) =>
        prev.length === next.length && prev.every((user, index) => user.id === next[index].id) ? prev : next,
      );
    }

    const first = window.setTimeout(update, 0);
    const timer = rows?.length ? window.setInterval(update, 1000) : undefined;
    return () => {
      window.clearTimeout(first);
      if (timer) window.clearInterval(timer);
    };
  }, [rows, skewMs]);

  return users;
}

export function useChatApp({ initialGroups, initialGroupId, initialError, realtime }: UseChatAppOptions) {
  const router = useRouter();
  /** The session ended (signed out elsewhere, expired): go to sign-in instead of failing quietly. */
  const leaveIfSignedOut = useCallback(
    (result: { ok: boolean; code?: string }) => {
      if (!result.ok && result.code === "UNAUTHENTICATED") router.replace("/sign-in?callbackURL=%2Fdashboard");
    },
    [router],
  );
  const [groups, setGroups] = useState(initialGroups);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(initialGroupId);
  // Below lg the chat list fills the screen while open; from lg it is always shown. Open on load when no chat is picked yet.
  const [sidebarOpen, setSidebarOpen] = useState(initialGroupId === null);
  const [messages, setMessages] = useState<Record<string, ChatMessageView[]>>({});
  // Messages on their way to the server, shown as "Sending" until the send resolves.
  const [pending, setPending] = useState<Record<string, PendingMessage[]>>({});
  const [threadError, setThreadError] = useState<string | null>(null);
  const [sidebarError, setSidebarError] = useState<string | null>(initialError);
  // Live queries per group, and groups whose live updates failed (those poll instead).
  const [liveQueries, setLiveQueries] = useState<Record<string, GroupLive>>({});
  const [pollGroups, setPollGroups] = useState<Record<string, true>>({});
  const [typingRows, setTypingRows] = useState<Record<string, readonly TypingRow[]>>({});
  const [readRows, setReadRows] = useState<Record<string, readonly ReadRow[]>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryState | null>(null);
  // Whose profile dialog is open, if any.
  const [profileId, setProfileId] = useState<string | null>(null);
  // Details column: null = default (shown on wide screens only), else the user's choice.
  const [infoOpen, setInfoOpen] = useState<boolean | null>(null);
  // Infinite scroll per group: an older page is loading, or the first message is loaded.
  const [olderState, setOlderState] = useState<Record<string, "loading" | "done">>({});
  // Newest `updatedAt` per group: the polling cursor (covers edits and unsends too).
  const cursorRef = useRef<Record<string, string>>({});
  // Last typing ping, so pings go out at most every TYPING_PING_MS.
  const typingPingRef = useRef<{ groupId: string; at: number } | null>(null);
  // Newest message id marked read per group, so each one is sent once.
  const markedReadRef = useRef<Record<string, string>>({});
  // Group whose older page is in flight: scroll events can outrun the re-render.
  const loadingOlderRef = useRef<string | null>(null);

  const activeGroup = groups.find((group) => group.id === activeGroupId) ?? null;
  const canRead = Boolean(activeGroup?.isMember);
  const usePolling = !realtime || Boolean(activeGroupId && pollGroups[activeGroupId]);
  const activeLive = activeGroupId && canRead && !pollGroups[activeGroupId] ? liveQueries[activeGroupId] ?? null : null;
  const activeMessages = activeGroupId ? messages[activeGroupId] : undefined;

  const refreshGroups = useCallback(async () => {
    const result = await listGroupsAction();
    leaveIfSignedOut(result);
    if (result.ok) {
      setGroups(result.data);
      setSidebarError(null);
    }
    return result;
  }, [leaveIfSignedOut]);

  /** Moves the polling cursor and the sidebar preview to the newest message. */
  const trackNewest = useCallback((groupId: string, list: ChatMessageView[]) => {
    for (const message of list) {
      if (!cursorRef.current[groupId] || message.updatedAt > cursorRef.current[groupId]) {
        cursorRef.current[groupId] = message.updatedAt;
      }
    }

    const last = list.reduce<ChatMessageView | undefined>(
      (newest, message) => (!newest || message.createdAt > newest.createdAt ? message : newest),
      undefined,
    );
    if (!last) return;
    setGroups((prev) =>
      prev.map((group) =>
        group.id === groupId && (!group.lastMessage || last.createdAt >= group.lastMessage.createdAt)
          ? {
              ...group,
              lastMessage: {
                body: last.body,
                authorName: last.author.name,
                createdAt: last.createdAt,
                unsent: Boolean(last.deletedAt),
              },
            }
          : group,
      ),
    );
  }, []);

  /** Adds new messages and replaces changed ones (edits, unsends), oldest first. */
  const mergeMessages = useCallback(
    (groupId: string, incoming: ChatMessageView[]) => {
      setMessages((prev) => {
        if (prev[groupId] && incoming.length === 0) return prev;
        const byId = new Map((prev[groupId] ?? []).map((message) => [message.id, message]));
        for (const message of incoming) byId.set(message.id, message);
        const merged = [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        return { ...prev, [groupId]: merged };
      });
      trackNewest(groupId, incoming);
    },
    [trackNewest],
  );

  /**
   * A live result is the whole latest page (newest first), so it replaces the list.
   * Messages this tab just sent that the stream hasn't delivered yet are kept at the end.
   */
  const applyLiveRows = useCallback(
    (groupId: string, rows: readonly LiveMessageRow[]) => {
      const live = rows.map(liveRowToMessage).reverse();
      const oldest = live[0];
      const newest = live[live.length - 1];
      setMessages((prev) => {
        const liveIds = new Set(live.map((message) => message.id));
        const rest = (prev[groupId] ?? []).filter((message) => !liveIds.has(message.id));
        // Older pages loaded by scrolling up stay above the live window.
        // shortcut: edits/unsends/reactions on those older messages show after a reload, not live.
        const older = oldest ? rest.filter((message) => message.createdAt < oldest.createdAt) : [];
        const pending = rest.filter((message) => !newest || message.createdAt > newest.createdAt);
        return { ...prev, [groupId]: [...older, ...live, ...pending] };
      });
      trackNewest(groupId, live);
    },
    [trackNewest],
  );

  const applyTypingRows = useCallback((groupId: string, rows: readonly TypingRow[]) => {
    setTypingRows((prev) => ({ ...prev, [groupId]: rows }));
  }, []);

  const applyReadRows = useCallback((groupId: string, rows: readonly ReadRow[]) => {
    setReadRows((prev) => ({ ...prev, [groupId]: rows }));
  }, []);

  /** Live updates stopped for good (an error state is final): poll this group instead. */
  const fallBackToPolling = useCallback((groupId: string) => {
    setPollGroups((prev) => (prev[groupId] ? prev : { ...prev, [groupId]: true }));
  }, []);

  // Open live updates (messages + typing) for the group being read.
  useEffect(() => {
    if (!realtime || !activeGroupId || !canRead || liveQueries[activeGroupId] || pollGroups[activeGroupId]) return;
    const groupId = activeGroupId;
    let cancelled = false;

    Promise.all([
      fetchLiveSeal<LiveMessageRow>(groupId, "messages"),
      fetchLiveSeal<TypingRow>(groupId, "typing").catch(() => null),
      fetchLiveSeal<ReadRow>(groupId, "reads").catch(() => null),
    ])
      .then(([messagesSeal, typingSeal, readsSeal]) => {
        if (cancelled) return;
        if (!messagesSeal) {
          fallBackToPolling(groupId);
          return;
        }
        setLiveQueries((prev) => ({
          ...prev,
          [groupId]: { messages: messagesSeal.query, typing: typingSeal?.query ?? null,
            reads: readsSeal?.query ?? null,
            skewMs: messagesSeal.skewMs },
        }));
      })
      .catch(() => {
        if (!cancelled) fallBackToPolling(groupId);
      });

    return () => {
      cancelled = true;
    };
  }, [realtime, activeGroupId, canRead, liveQueries, pollGroups, fallBackToPolling]);

  // Without live updates: load the open group's messages, then poll while the tab is visible.
  useEffect(() => {
    if (!usePolling || !activeGroupId || !canRead) return;
    const groupId = activeGroupId;
    let cancelled = false;

    async function poll() {
      if (document.hidden) return;
      const [result, reads] = await Promise.all([
        listMessagesAction(groupId, cursorRef.current[groupId]),
        listReadsAction(groupId),
      ]);
      leaveIfSignedOut(result);
      if (cancelled) return;
      if (result.ok) {
        mergeMessages(groupId, result.data);
      } else {
        setThreadError(result.error);
      }
      // Receipts are extra: a failed read (rate limit) just keeps the last ones.
      if (reads.ok) applyReadRows(groupId, reads.data);
    }

    void poll();
    const timer = window.setInterval(poll, MESSAGE_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [usePolling, activeGroupId, canRead, mergeMessages, applyReadRows, leaveIfSignedOut]);

  // Read receipts: tell the server how far this user has seen the open group, while the tab is visible.
  // shortcut: counts as seen when the chat is open, even if scrolled up; check scroll position if that matters.
  const newestId = activeMessages?.[activeMessages.length - 1]?.id;
  useEffect(() => {
    if (!activeGroupId || !canRead || !newestId) return;
    const groupId = activeGroupId;
    function mark() {
      if (document.hidden || !newestId || markedReadRef.current[groupId] === newestId) return;
      markedReadRef.current[groupId] = newestId;
      // Clear the badge now rather than at the next chat-list refresh.
      setGroups((prev) =>
        prev.some((group) => group.id === groupId && group.unreadCount)
          ? prev.map((group) => (group.id === groupId ? { ...group, unreadCount: 0 } : group))
          : prev,
      );
      void markReadAction(groupId, newestId).then((result) => {
        if (!result.ok && markedReadRef.current[groupId] === newestId) delete markedReadRef.current[groupId];
      });
    }
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [activeGroupId, canRead, newestId]);

  // Keep member counts, previews and new groups fresh; checking in also marks you online.
  useEffect(() => {
    function refreshContacts() {
      void listContactsAction().then((result) => {
        if (result.ok) setContacts(result.data);
      });
    }
    refreshContacts();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void refreshGroups();
      refreshContacts();
    }, GROUP_POLL_MS);
    return () => window.clearInterval(timer);
  }, [refreshGroups]);

  // Switching groups or leaving the page stops this user's typing indicator.
  useEffect(() => {
    function stopTyping() {
      const ping = typingPingRef.current;
      if (!ping) return;
      typingPingRef.current = null;
      postTyping(ping.groupId, false);
    }
    window.addEventListener("pagehide", stopTyping);
    return () => {
      window.removeEventListener("pagehide", stopTyping);
      stopTyping();
    };
  }, [activeGroupId]);

  /** Composer text changed: ping "typing" (throttled), or stop when the box is emptied. */
  function notifyTyping(value: string) {
    if (!realtime || !activeGroupId || !canRead) return;
    const ping = typingPingRef.current;

    if (!value.trim()) {
      if (ping) {
        typingPingRef.current = null;
        postTyping(ping.groupId, false);
      }
      return;
    }

    const now = Date.now();
    if (!ping || ping.groupId !== activeGroupId || now - ping.at >= CHAT_LIMITS.TYPING_PING_MS) {
      typingPingRef.current = { groupId: activeGroupId, at: now };
      postTyping(activeGroupId, true);
    }
  }

  function selectGroup(groupId: string | null) {
    setActiveGroupId(groupId);
    setThreadError(null);
    setEditingId(null);
    setHistory(null);
    setUrlGroup(groupId);
    setSidebarOpen(groupId === null);
  }

  async function createGroup(name: string): Promise<boolean> {
    setSidebarError(null);
    const result = await createGroupAction(name);
    if (!result.ok) {
      setSidebarError(result.error);
      return false;
    }
    await refreshGroups();
    selectGroup(result.data.id);
    return true;
  }

  async function joinGroup() {
    if (!activeGroupId) return;
    setThreadError(null);
    const result = await joinGroupAction(activeGroupId);
    if (!result.ok) {
      setThreadError(result.error);
      return;
    }
    await refreshGroups();
  }

  async function leaveGroup() {
    // Confirmed in the details panel (two-step Leave button).
    if (!activeGroup) return;
    const groupId = activeGroup.id;
    const result = await leaveGroupAction(groupId);
    if (!result.ok) {
      setThreadError(result.error);
      return;
    }
    delete cursorRef.current[groupId];
    setMessages((prev) => withoutKey(prev, groupId));
    setOlderState((prev) => withoutKey(prev, groupId));
    setTypingRows((prev) => withoutKey(prev, groupId));
    setReadRows((prev) => withoutKey(prev, groupId));
    delete markedReadRef.current[groupId];
    // The sealed queries join through membership; fresh ones are needed after re-joining.
    setLiveQueries((prev) => withoutKey(prev, groupId));
    selectGroup(null);
    await refreshGroups();
  }

  /** Archive or unarchive a chat for this user; the sidebar refreshes. */
  async function archiveGroup(groupId: string, archived: boolean) {
    const result = await archiveGroupAction(groupId, archived);
    if (!result.ok) setSidebarError(result.error);
    await refreshGroups();
  }

  /** Mute or unmute a chat's push notifications for this user. */
  async function muteGroup(groupId: string, option: MuteOption | "unmute") {
    const result = await muteGroupAction(groupId, option);
    if (!result.ok) setSidebarError(result.error);
    await refreshGroups();
  }

  /** Infinite scroll: prepend the page before the oldest loaded message. */
  async function loadOlderMessages() {
    const groupId = activeGroupId;
    const oldest = activeMessages?.[0];
    if (!groupId || !oldest || olderState[groupId] || loadingOlderRef.current === groupId) return;
    loadingOlderRef.current = groupId;
    setOlderState((prev) => ({ ...prev, [groupId]: "loading" }));
    const result = await listOlderMessagesAction(groupId, oldest.id).finally(() => {
      loadingOlderRef.current = null;
    });
    leaveIfSignedOut(result);
    if (!result.ok) {
      setThreadError(result.error);
      setOlderState((prev) => withoutKey(prev, groupId));
      return;
    }
    mergeMessages(groupId, result.data.messages);
    setOlderState((prev) => (result.data.hasMore ? withoutKey(prev, groupId) : { ...prev, [groupId]: "done" }));
  }

  async function sendMessage(body: string): Promise<boolean> {
    if (!activeGroupId) return false;
    const groupId = activeGroupId;
    // The server clears the typing row when the message is saved.
    typingPingRef.current = null;
    const draft: PendingMessage = { id: `pending-${crypto.randomUUID()}`, body, createdAt: new Date().toISOString() };
    setPending((prev) => ({ ...prev, [groupId]: [...(prev[groupId] ?? []), draft] }));
    const result = await sendMessageAction(groupId, body);
    setPending((prev) => ({ ...prev, [groupId]: (prev[groupId] ?? []).filter((message) => message.id !== draft.id) }));
    if (!result.ok) {
      setThreadError(result.error);
      return false;
    }
    setThreadError(null);
    mergeMessages(groupId, [result.data]);
    return true;
  }

  function startEdit(messageId: string) {
    setThreadError(null);
    setEditingId(messageId);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(body: string): Promise<boolean> {
    if (!activeGroupId || !editingId) return false;
    const result = await editMessageAction(editingId, body);
    if (!result.ok) {
      setThreadError(result.error);
      return false;
    }
    setThreadError(null);
    mergeMessages(activeGroupId, [result.data]);
    setEditingId(null);
    return true;
  }

  async function unsendMessage(messageId: string) {
    if (!activeGroupId) return;
    if (!window.confirm("Unsend this message? It will be removed for everyone, along with its edit history.")) return;
    const result = await unsendMessageAction(messageId);
    if (!result.ok) {
      setThreadError(result.error);
      return;
    }
    setThreadError(null);
    if (editingId === messageId) setEditingId(null);
    mergeMessages(activeGroupId, [result.data]);
  }

  /** Replace one message's reactions in place (the polling cursor is left alone). */
  function setReactions(groupId: string, messageId: string, reactions: Record<string, ReactionKey>) {
    setMessages((prev) => ({
      ...prev,
      [groupId]: (prev[groupId] ?? []).map((message) => (message.id === messageId ? { ...message, reactions } : message)),
    }));
  }

  /** Toggle the user's reaction: shown at once, undone if the server refuses. */
  async function reactToMessage(messageId: string, reaction: ReactionKey, userId: string) {
    if (!activeGroupId) return;
    const groupId = activeGroupId;
    const before = messages[groupId]?.find((message) => message.id === messageId)?.reactions ?? {};
    const next = { ...before };
    if (next[userId] === reaction) delete next[userId];
    else next[userId] = reaction;
    setReactions(groupId, messageId, next);

    const result = await reactMessageAction(messageId, reaction);
    if (result.ok) {
      setReactions(groupId, messageId, result.data.reactions);
    } else {
      setReactions(groupId, messageId, before);
      setThreadError(result.error);
    }
  }

  const isWide = () => window.matchMedia("(min-width: 1280px)").matches;

  function toggleInfo() {
    setInfoOpen((open) => !(open ?? isWide()));
  }

  function closeInfo() {
    setInfoOpen(false);
  }

  /** Scroll the thread to a message and flash it; false when it isn't loaded. */
  function jumpToMessage(messageId: string): boolean {
    const element = document.getElementById(`message-${messageId}`);
    if (!element) return false;
    // On narrow screens the panel covers the thread: close it first.
    if (!isWide()) setInfoOpen(false);
    element.scrollIntoView({ block: "center", behavior: "smooth" });
    // Ring the bubble for a moment so the eye finds it.
    const bubble = element.querySelector("[data-bubble]") ?? element;
    const ring = ["ring-2", "ring-primary", "ring-offset-2", "ring-offset-(--part-bg)"];
    bubble.classList.add(...ring);
    window.setTimeout(() => bubble.classList.remove(...ring), 1800);
    return true;
  }

  async function openHistory(messageId: string) {
    setHistory({ messageId });
    const result = await messageHistoryAction(messageId);
    setHistory((current) =>
      current?.messageId !== messageId
        ? current
        : result.ok
          ? { messageId, versions: result.data }
          : { messageId, error: result.error },
    );
  }

  function closeHistory() {
    setHistory(null);
  }

  return {
    groups,
    contacts,
    activeGroup,
    activeMessages,
    activeLive,
    // A full first page means there may be more before it.
    hasOlder:
      Boolean(activeGroupId && olderState[activeGroupId] !== "done") &&
      (activeMessages?.length ?? 0) >= CHAT_LIMITS.MESSAGE_PAGE,
    loadingOlder: Boolean(activeGroupId && olderState[activeGroupId] === "loading"),
    loadOlderMessages,
    activeTypingRows: activeGroupId ? typingRows[activeGroupId] : undefined,
    activeReadRows: activeGroupId ? readRows[activeGroupId] : undefined,
    activePending: activeGroupId ? pending[activeGroupId] : undefined,
    applyLiveRows,
    applyTypingRows,
    applyReadRows,
    fallBackToPolling,
    threadError,
    sidebarError,
    editingMessage: editingId ? activeMessages?.find((message) => message.id === editingId) ?? null : null,
    history,
    selectGroup,
    createGroup,
    joinGroup,
    archiveGroup,
    muteGroup,
    leaveGroup,
    sendMessage,
    notifyTyping,
    startEdit,
    cancelEdit,
    saveEdit,
    unsendMessage,
    reactToMessage,
    // true/false = the user's choice; null = CSS decides (open on wide screens).
    infoVisible: infoOpen ?? false,
    infoClass: infoOpen === null ? "hidden xl:flex" : infoOpen ? "flex" : "hidden",
    sidebarOpen,
    profileId,
    openProfile: setProfileId,
    closeProfile: () => setProfileId(null),
    /** From a profile's group list: open that chat and close the profile. */
    openGroupFromProfile: (groupId: string) => {
      setProfileId(null);
      selectGroup(groupId);
    },
    openSidebar: () => setSidebarOpen(true),
    toggleInfo,
    closeInfo,
    jumpToMessage,
    openHistory,
    closeHistory,
  };
}
