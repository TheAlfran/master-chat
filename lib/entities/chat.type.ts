import type { SealedLiveQuery } from "@neon/realtime/client";

export const CHAT_LIMITS = {
  GROUP_NAME_MAX: 80,
  MESSAGE_MAX: 2000,
  /** Messages per page: the latest page loads first, older pages on scroll up. */
  MESSAGE_PAGE: 30,
  /** Send a typing ping at most this often while the user types. */
  TYPING_PING_MS: 3000,
  /** A typing row older than this means the person stopped. */
  TYPING_TTL_MS: 6000,
  SEARCH_MIN: 2,
  SEARCH_MAX: 100,
  SEARCH_RESULTS: 30,
  /** People shown in the chat list's "active" strip. */
  CONTACTS_MAX: 50,
  /** Seen this recently (s) counts as online: the app checks in every 15 s while open. */
  ONLINE_WITHIN_S: 60,
} as const;

/** The reactions anyone can add to a message, in picker order. */
/** The six reactions, in picker order. Stored keys outside this list are ignored when read. */
export const REACTIONS = {
  like: "👍",
  heart: "❤️",
  haha: "😂",
  silly: "😜",
  wow: "😮",
  pray: "🙏",
} as const;

export type ReactionKey = keyof typeof REACTIONS;

export function isReactionKey(value: unknown): value is ReactionKey {
  return typeof value === "string" && Object.hasOwn(REACTIONS, value);
}

/** Mute choices; `minutes: null` lasts until the user unmutes. */
export const MUTE_OPTIONS = {
  "5m": { label: "For 5 minutes", minutes: 5 },
  "10m": { label: "For 10 minutes", minutes: 10 },
  "30m": { label: "For 30 minutes", minutes: 30 },
  "1h": { label: "For 1 hour", minutes: 60 },
  forever: { label: "Until I turn it back on", minutes: null },
} as const;

export type MuteOption = keyof typeof MUTE_OPTIONS;

export function isMuteOption(value: unknown): value is MuteOption {
  return typeof value === "string" && Object.hasOwn(MUTE_OPTIONS, value);
}

/** "Until I turn it back on" is stored as this year. */
export const MUTED_FOREVER_YEAR = 9999;

/** One page of older messages (oldest first) and whether there are more before it. */
export type OlderMessagesPage = { messages: ChatMessageView[]; hasMore: boolean };

export type ChatGroupSummary = {
  id: string;
  name: string;
  memberCount: number;
  isMember: boolean;
  /** Archived by you, with no newer message since. */
  archived: boolean;
  /** Muted by you until then (ISO), or null. Year 9999 means until you unmute. */
  mutedUntil: string | null;
  /** Messages from others you haven't seen yet; 0 when you aren't a member. */
  unreadCount: number;
  lastMessage: {
    body: string;
    authorName: string;
    createdAt: string;
    /** The latest message was unsent: show a placeholder instead of the body. */
    unsent: boolean;
  } | null;
  /** The latest reaction someone else left on one of your messages here. */
  lastReaction: {
    reactorName: string;
    reaction: ReactionKey;
    /** The message they reacted to. */
    body: string;
    at: string;
  } | null;
};

/** Card preview: the reaction when it is newer than the last message (like Messenger). */
export function showsReaction(group: ChatGroupSummary): group is ChatGroupSummary & { lastReaction: NonNullable<ChatGroupSummary["lastReaction"]> } {
  return Boolean(group.lastReaction && (!group.lastMessage || group.lastReaction.at > group.lastMessage.createdAt));
}

/** When the card last changed: newest message or reaction. Sorts the chat list. */
export function lastActivityAt(group: ChatGroupSummary): string {
  return showsReaction(group) ? group.lastReaction.at : (group.lastMessage?.createdAt ?? "");
}

export type ChatMessageView = {
  id: string;
  groupId: string;
  body: string;
  createdAt: string;
  /** Last edit, or null. */
  editedAt: string | null;
  /** When the author unsent it, or null. An unsent message has an empty body. */
  deletedAt: string | null;
  /** Last create/edit/unsend/reaction; the polling cursor. */
  updatedAt: string;
  /** userId → reaction; one per person. */
  reactions: Record<string, ReactionKey>;
  author: {
    id: string;
    name: string;
  };
};

/** A member of a group, for the info panel. */
export type GroupMember = {
  id: string;
  name: string;
  joinedAt: string;
};

/** One version of a message, oldest first; the last one is the current text. */
export type MessageVersion = {
  body: string;
  writtenAt: string;
};

/** Someone typing in a group, as shown under the thread. */
export type TypingUser = {
  id: string;
  name: string;
};

/** A row of the live typing query. `updated_at` is on Neon's clock. */
export type TypingRow = {
  user_id: string;
  user_name: string;
  updated_at: Date | string;
};

/** A member's receipts: `created_at` of the newest message that reached their app, and of the newest they have seen. */
export type ReadRow = {
  user_id: string;
  user_name: string;
  last_read_at: Date | string | null;
  last_delivered_at: Date | string | null;
};

/** Which live query a seal is for. */
export type LiveKind = "messages" | "typing" | "reads";

export type ChatResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: "RATE_LIMITED" | "UNAUTHENTICATED" };

export type CreateGroupInput = {
  name: string;
  userId: string;
};

export type SendMessageInput = {
  groupId: string;
  userId: string;
  body: string;
};

/** A row of the live messages query (snake_case: Realtime keys rows by column name). */
export type LiveMessageRow = {
  id: string;
  group_id: string;
  body: string;
  created_at: Date | string;
  edited_at: Date | string | null;
  deleted_at: Date | string | null;
  updated_at: Date | string;
  /** jsonb; may arrive as text. */
  reactions: Record<string, ReactionKey> | string | null;
  author_id: string;
  author_name: string;
};

/** Keeps only known reactions, whether the column arrives as an object or as JSON text. */
export function parseReactions(value: unknown): Record<string, ReactionKey> {
  const raw = typeof value === "string" ? (JSON.parse(value) as unknown) : value;
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(Object.entries(raw).filter(([, reaction]) => isReactionKey(reaction)));
}

export function liveRowToMessage(row: LiveMessageRow): ChatMessageView {
  return {
    id: row.id,
    groupId: row.group_id,
    body: row.body,
    createdAt: new Date(row.created_at).toISOString(),
    editedAt: row.edited_at ? new Date(row.edited_at).toISOString() : null,
    deletedAt: row.deleted_at ? new Date(row.deleted_at).toISOString() : null,
    updatedAt: new Date(row.updated_at).toISOString(),
    reactions: parseReactions(row.reactions),
    author: { id: row.author_id, name: row.author_name },
  };
}

/** A sealed live query plus Neon's clock (ms) when it was sealed, for converting `expiresAt`. */
export type LiveSeal<Row> = {
  sealedQuery: SealedLiveQuery<Row>;
  now: number;
};

/** A member who has seen a message (read receipts under the thread). */
export type SeenUser = {
  id: string;
  name: string;
};

/** A message this tab is still sending ("Sending" bubble); `createdAt` is the browser's clock. */
export type PendingMessage = {
  id: string;
  body: string;
  createdAt: string;
};

/** Someone who shares a group with you, for the "active" strip. */
export type Contact = {
  id: string;
  name: string;
  /** Seconds since they last had the app open (Postgres clock); null if never. */
  secondsAgo: number | null;
};

/** Online, or "5m" / "2h" / "3d" since last seen; null when never seen. */
export function presenceLabel(secondsAgo: number | null): string | null {
  if (secondsAgo === null) return null;
  if (secondsAgo < CHAT_LIMITS.ONLINE_WITHIN_S) return "online";
  const minutes = Math.floor(secondsAgo / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d` : `${Math.floor(days / 7)}w`;
}
