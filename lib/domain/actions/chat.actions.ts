"use server";

/**
 * Chat actions — each follows the inline AAA template from `users.actions.ts`:
 * Authentication → Authorization → work → Accounting.
 */

import { after } from "next/server";
import { auth } from "@/lib/domain/services/auth.service";
import {
  archiveGroup,
  createGroup,
  getGroups,
  getMessages,
  getOlderMessages,
  joinGroup,
  editMessage,
  getMembers,
  getMessageHistory,
  leaveGroup,
  muteGroup,
  reactToMessage,
  searchGroupMessages,
  sealLive,
  sendMessage,
  unsendMessage,
  updateTyping,
  markGroupRead,
  getReads,
  getContacts,
} from "@/lib/domain/services/chat.service";
import { notifyGroup, notifyMember } from "@/lib/domain/services/push.service";
import { checkRateLimit } from "@/lib/domain/services/rate-limit.service";
import { logAction } from "@/lib/domain/usecases/auth/log_action.usecase";
import { REACTIONS } from "@/lib/entities/chat.type";
import type {
  ChatGroupSummary,
  Contact,
  ChatMessageView,
  ChatResult,
  GroupMember,
  LiveKind,
  LiveMessageRow,
  LiveSeal,
  MessageVersion,
  MuteOption,
  OlderMessagesPage,
  ReactionKey,
  TypingRow,
  ReadRow,
} from "@/lib/entities/chat.type";
import { hasPermission, USER_PERMISSION } from "@/lib/entities/users.type";

const AUTH_REQUIRED = "Your session has expired. Sign in again.";
const NOT_AUTHORIZED = "You are not authorized for this action.";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error.";
}

function preview(body: string): string {
  return body.length > 120 ? `${body.slice(0, 117)}…` : body;
}

export async function listGroupsAction(): Promise<ChatResult<ChatGroupSummary[]>> {
  const action = "chat:list-groups";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("LIST_GROUPS", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role });
      return limit;
    }

    const groups = await getGroups(userSession.user.id);

    await logAction({ userId: userSession.user.id, action, success: true, role: userSession.user.role });
    return { ok: true, data: groups };
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}

export async function listContactsAction(): Promise<ChatResult<Contact[]>> {
  const action = "chat:list-contacts";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("LIST_CONTACTS", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role });
      return limit;
    }

    const contacts = await getContacts(userSession.user.id);

    await logAction({ userId: userSession.user.id, action, success: true, role: userSession.user.role });
    return { ok: true, data: contacts };
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}

export async function createGroupAction(name: string): Promise<ChatResult<{ id: string }>> {
  const action = "chat:create-group";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("CREATE_GROUP", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role });
      return limit;
    }

    const result = await createGroup(name, userSession.user.id);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: result.ok ? { groupId: result.data.id } : undefined,
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}

export async function joinGroupAction(groupId: string): Promise<ChatResult> {
  const action = "chat:join-group";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("MEMBERSHIP", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    const result = await joinGroup(groupId, userSession.user.id);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { groupId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** Archive (true) or unarchive (false) a chat for the caller only. */
export async function archiveGroupAction(groupId: string, archived: boolean): Promise<ChatResult> {
  const action = "chat:archive-group";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId, archived } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId, archived } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("GROUP_SETTINGS", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId, archived } });
      return limit;
    }

    const result = await archiveGroup(groupId, userSession.user.id, archived);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { groupId, archived },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId, archived } });
    return { ok: false, error: message };
  }
}

/** Mute a chat's notifications for the caller (`MUTE_OPTIONS` key), or `"unmute"`. */
export async function muteGroupAction(groupId: string, option: MuteOption | "unmute"): Promise<ChatResult> {
  const action = "chat:mute-group";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId, option } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId, option } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("GROUP_SETTINGS", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId, option } });
      return limit;
    }

    const result = await muteGroup(groupId, userSession.user.id, option);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { groupId, option },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId, option } });
    return { ok: false, error: message };
  }
}

export async function leaveGroupAction(groupId: string): Promise<ChatResult> {
  const action = "chat:leave-group";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("MEMBERSHIP", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    const result = await leaveGroup(groupId, userSession.user.id);

    await logAction({ userId: userSession.user.id, action, success: true, role: userSession.user.role, metadata: { groupId } });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** Latest page of messages, or only those newer than `after` (ISO time) when polling. */
export async function listMessagesAction(
  groupId: string,
  after?: string,
): Promise<ChatResult<ChatMessageView[]>> {
  const action = "chat:list-messages";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("LIST_MESSAGES", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    // Polled every few seconds: account only for failures to keep the log readable.
    const result = await getMessages(groupId, userSession.user.id, after);
    if (!result.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: result.error, role: userSession.user.role, metadata: { groupId } });
    }
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** The page of messages before `beforeId`, for infinite scroll. */
export async function listOlderMessagesAction(
  groupId: string,
  beforeId: string,
): Promise<ChatResult<OlderMessagesPage>> {
  const action = "chat:list-older-messages";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("OLDER_MESSAGES", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    // Account only for failures, like listing messages.
    const result = await getOlderMessages(groupId, userSession.user.id, beforeId);
    if (!result.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: result.error, role: userSession.user.role, metadata: { groupId } });
    }
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

export async function sendMessageAction(groupId: string, body: string): Promise<ChatResult<ChatMessageView>> {
  const action = "chat:send-message";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("SEND_MESSAGE", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    const author = { id: userSession.user.id, name: userSession.user.name };
    const result = await sendMessage(groupId, author, body);

    if (result.ok) {
      // Push to other members after the response is sent, so sending stays fast.
      after(() =>
        notifyGroup(groupId, author.id, {
          title: author.name,
          body: preview(result.data.body),
          url: `/dashboard?group=${groupId}`,
          tag: `group-${groupId}`,
        }).catch((error) => console.error("[push]", error)),
      );
    }

    await logAction({
      userId: author.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { groupId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/**
 * Sealed live query for a group's messages or typing (Neon Realtime). `data` is null when
 * Realtime isn't configured, and the client polls instead. Renewed about once a minute
 * through `app/api/chat/live`, so — like polling — only failures are accounted.
 */
export async function liveQueryAction(
  groupId: string,
  kind: LiveKind,
): Promise<ChatResult<LiveSeal<LiveMessageRow> | LiveSeal<TypingRow> | LiveSeal<ReadRow> | null>> {
  const action = `chat:live-${kind}`;

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("LIVE_QUERIES", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    const result = await sealLive(groupId, userSession.user.id, kind);
    if (!result.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: result.error, role: userSession.user.role, metadata: { groupId } });
    }
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** Edit your own message; the previous text is kept as history. */
export async function editMessageAction(messageId: string, body: string): Promise<ChatResult<ChatMessageView>> {
  const action = "chat:edit-message";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { messageId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { messageId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("EDIT_MESSAGE", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { messageId } });
      return limit;
    }

    const author = { id: userSession.user.id, name: userSession.user.name };
    const result = await editMessage(messageId, author, body);

    await logAction({
      userId: author.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { messageId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { messageId } });
    return { ok: false, error: message };
  }
}

/** Unsend your own message: its text and edit history are erased for everyone. */
export async function unsendMessageAction(messageId: string): Promise<ChatResult<ChatMessageView>> {
  const action = "chat:unsend-message";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { messageId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { messageId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("UNSEND_MESSAGE", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { messageId } });
      return limit;
    }

    const author = { id: userSession.user.id, name: userSession.user.name };
    const result = await unsendMessage(messageId, author);

    await logAction({
      userId: author.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { messageId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { messageId } });
    return { ok: false, error: message };
  }
}

/** Toggle the caller's reaction (`REACTIONS` key) on a message. */
export async function reactMessageAction(
  messageId: string,
  reaction: string,
): Promise<ChatResult<{ messageId: string; reactions: Record<string, ReactionKey>; updatedAt: string }>> {
  const action = "chat:react-message";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { messageId, reaction } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { messageId, reaction } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("REACT", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { messageId, reaction } });
      return limit;
    }

    const { result, notice } = await reactToMessage(messageId, userSession.user.id, reaction);
    if (notice) {
      const reactor = userSession.user;
      // Tell the author after the response is sent, so reacting stays instant.
      after(() =>
        notifyMember(notice.groupId, notice.authorId, {
          title: `${reactor.name} reacted ${REACTIONS[notice.reaction]} to your message`,
          body: preview(notice.body),
          url: `/dashboard?group=${notice.groupId}`,
          // One notification per message: a new reaction replaces the previous one.
          tag: `reaction-${notice.messageId}`,
        }).catch((error) => console.error("[push]", error)),
      );
    }

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { messageId, reaction },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { messageId, reaction } });
    return { ok: false, error: message };
  }
}

/** Every version of an edited message, for members of its group. */
export async function messageHistoryAction(messageId: string): Promise<ChatResult<MessageVersion[]>> {
  const action = "chat:message-history";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { messageId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { messageId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("MESSAGE_HISTORY", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { messageId } });
      return limit;
    }

    const result = await getMessageHistory(messageId, userSession.user.id);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { messageId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { messageId } });
    return { ok: false, error: message };
  }
}

/** Members of a group, for the info panel. */
export async function listMembersAction(groupId: string): Promise<ChatResult<GroupMember[]>> {
  const action = "chat:list-members";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("LIST_MEMBERS", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    const result = await getMembers(groupId, userSession.user.id);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { groupId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** Search a group's messages. */
export async function searchMessagesAction(groupId: string, query: string): Promise<ChatResult<ChatMessageView[]>> {
  const action = "chat:search-messages";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required.", metadata: { groupId } });
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("SEARCH_MESSAGES", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role, metadata: { groupId } });
      return limit;
    }

    const result = await searchGroupMessages(groupId, userSession.user.id, query);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
      metadata: { groupId },
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/**
 * Start (refresh) or stop your typing indicator. Sent every few seconds while typing, via
 * `app/api/chat/typing` so it never queues behind a send; only failures are accounted.
 */
export async function typingAction(groupId: string, typing: boolean): Promise<ChatResult> {
  const action = "chat:typing";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_WRITE)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("TYPING", userSession.user.id);
    if (!limit.ok) return limit;

    const result = await updateTyping(groupId, userSession.user.id, typing);
    if (!result.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: result.error, role: userSession.user.role, metadata: { groupId } });
    }
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** The user has seen the open group up to `messageId` (read receipts). */
export async function markReadAction(groupId: string, messageId: string): Promise<ChatResult> {
  const action = "chat:mark-read";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("READ_RECEIPTS", userSession.user.id);
    if (!limit.ok) return limit;

    const result = await markGroupRead(groupId, userSession.user.id, messageId);
    if (!result.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: result.error, role: userSession.user.role, metadata: { groupId } });
    }
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}

/** How far the other members have read the group: polling fallback for live reads. */
export async function listReadsAction(groupId: string): Promise<ChatResult<ReadRow[]>> {
  const action = "chat:list-reads";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      return { ok: false, error: AUTH_REQUIRED, code: "UNAUTHENTICATED" };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role, metadata: { groupId } });
      return { ok: false, error: NOT_AUTHORIZED };
    }

    const limit = await checkRateLimit("READ_RECEIPTS", userSession.user.id);
    if (!limit.ok) return limit;

    const result = await getReads(groupId, userSession.user.id);
    if (!result.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: result.error, role: userSession.user.role, metadata: { groupId } });
    }
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message, metadata: { groupId } });
    return { ok: false, error: message };
  }
}
