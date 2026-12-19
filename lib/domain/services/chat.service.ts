import { DUPLICATE_MESSAGE_WINDOW_SECONDS } from "@/lib/entities/rate-limit.type";
import {
  CHAT_LIMITS,
  type ChatGroupSummary,
  type Contact,
  type ChatMessageView,
  type ChatResult,
  type GroupMember,
  type LiveKind,
  type LiveMessageRow,
  type LiveSeal,
  type MessageVersion,
  type ReactionKey,
  type ReadRow,
  type TypingRow,
  isMuteOption,
  isReactionKey,
  MUTE_OPTIONS,
  type OlderMessagesPage,
  parseReactions,
} from "@/lib/entities/chat.type";
import { createGroup as createGroupUseCase } from "../usecases/chat_group/create_group.usecase";
import { groupExists } from "../usecases/chat_group/group_exists.usecase";
import { listGroups } from "../usecases/chat_group/list_groups.usecase";
import { isMember } from "../usecases/chat_group_member/is_member.usecase";
import { joinGroup as joinGroupUseCase } from "../usecases/chat_group_member/join_group.usecase";
import { leaveGroup as leaveGroupUseCase } from "../usecases/chat_group_member/leave_group.usecase";
import { createMessage } from "../usecases/chat_message/create_message.usecase";
import { listMessages, listOlderMessages } from "../usecases/chat_message/list_messages.usecase";
import { editMessage as editMessageUseCase } from "../usecases/chat_message/edit_message.usecase";
import { getMessage } from "../usecases/chat_message/get_message.usecase";
import { setArchived, setMuted } from "../usecases/chat_group_member/set_member_prefs.usecase";
import { listMembers } from "../usecases/chat_group_member/list_members.usecase";
import { searchMessages as searchMessagesUseCase } from "../usecases/chat_message/search_messages.usecase";
import { hasRecentDuplicate } from "../usecases/chat_message/has_recent_duplicate.usecase";
import { reactToMessage as reactToMessageUseCase } from "../usecases/chat_message/react_message.usecase";
import { liveMessagesQuery } from "../usecases/chat_message/live_messages.usecase";
import { unsendMessage as unsendMessageUseCase } from "../usecases/chat_message/unsend_message.usecase";
import { listVersions } from "../usecases/chat_message_edit/list_versions.usecase";
import { liveTypingQuery } from "../usecases/chat_typing/live_typing.usecase";
import { clearTyping, setTyping } from "../usecases/chat_typing/set_typing.usecase";
import { listReads } from "../usecases/chat_read/list_reads.usecase";
import { liveReadsQuery } from "../usecases/chat_read/live_reads.usecase";
import { markDelivered, markRead } from "../usecases/chat_read/mark_read.usecase";
import { isRealtimeConfigured, sealLiveQuery } from "../usecases/chat_message/seal_live_query.usecase";
import { listContacts } from "../usecases/user_presence/list_contacts.usecase";
import { touchPresence } from "../usecases/user_presence/touch_presence.usecase";

/** People you share a group with and how recently each was around; asking means you are online. */
export async function getContacts(userId: string): Promise<Contact[]> {
  const [, contacts] = await Promise.all([touchPresence(userId), listContacts(userId)]);
  return contacts;
}

/** The chat list; fetching it means every group's latest message reached this user ("Delivered"). */
export async function getGroups(userId: string): Promise<ChatGroupSummary[]> {
  await markDelivered(userId);
  return listGroups(userId);
}

export async function createGroup(rawName: string, userId: string): Promise<ChatResult<{ id: string }>> {
  const name = rawName.trim().replace(/\s+/g, " ");

  if (!name) return { ok: false, error: "Group name is required." };
  if (name.length > CHAT_LIMITS.GROUP_NAME_MAX) {
    return { ok: false, error: `Group name must be ${CHAT_LIMITS.GROUP_NAME_MAX} characters or fewer.` };
  }

  return { ok: true, data: await createGroupUseCase({ name, userId }) };
}

export async function joinGroup(groupId: string, userId: string): Promise<ChatResult> {
  if (!(await groupExists(groupId))) return { ok: false, error: "Group not found." };
  await joinGroupUseCase(groupId, userId);
  return { ok: true, data: undefined };
}

/** Archive or unarchive a chat for this member only. */
export async function archiveGroup(groupId: string, userId: string, archived: unknown): Promise<ChatResult> {
  if (typeof archived !== "boolean") return { ok: false, error: "Invalid request." };
  if (!(await setArchived(groupId, userId, archived))) return { ok: false, error: "Join this group first." };
  return { ok: true, data: undefined };
}

/** Mute push notifications from a chat for this member (`MUTE_OPTIONS` key), or `"unmute"`. */
export async function muteGroup(groupId: string, userId: string, option: unknown): Promise<ChatResult> {
  if (option !== "unmute" && !isMuteOption(option)) return { ok: false, error: "Invalid mute option." };
  const minutes = option === "unmute" ? "unmute" : MUTE_OPTIONS[option].minutes;
  if (!(await setMuted(groupId, userId, minutes))) return { ok: false, error: "Join this group first." };
  return { ok: true, data: undefined };
}

export async function leaveGroup(groupId: string, userId: string): Promise<ChatResult> {
  await leaveGroupUseCase(groupId, userId);
  return { ok: true, data: undefined };
}

export async function getMessages(
  groupId: string,
  userId: string,
  after?: string,
): Promise<ChatResult<ChatMessageView[]>> {
  if (!(await isMember(groupId, userId))) {
    return { ok: false, error: "Join this group to read its messages." };
  }

  const afterDate = after ? new Date(after) : undefined;
  if (afterDate && Number.isNaN(afterDate.getTime())) {
    return { ok: false, error: "Invalid cursor." };
  }

  return { ok: true, data: await listMessages(groupId, afterDate) };
}

/** The page of messages before `beforeId` (infinite scroll), for members only. */
export async function getOlderMessages(
  groupId: string,
  userId: string,
  beforeId: unknown,
): Promise<ChatResult<OlderMessagesPage>> {
  if (typeof beforeId !== "string" || beforeId.length === 0 || beforeId.length > 64) {
    return { ok: false, error: "Invalid cursor." };
  }
  if (!(await isMember(groupId, userId))) {
    return { ok: false, error: "Join this group to read its messages." };
  }
  return { ok: true, data: await listOlderMessages(groupId, beforeId) };
}

export async function sendMessage(
  groupId: string,
  author: { id: string; name: string },
  rawBody: string,
): Promise<ChatResult<ChatMessageView>> {
  const body = validateBody(rawBody);
  if (!body.ok) return body;
  if (!(await isMember(groupId, author.id))) {
    return { ok: false, error: "Join this group to send messages." };
  }
  // Copy-paste flooding: the same text twice in a row is almost always spam or a double send.
  if (await hasRecentDuplicate(groupId, author.id, body.data, DUPLICATE_MESSAGE_WINDOW_SECONDS)) {
    return { ok: false, error: "You just sent that message." };
  }

  const row = await createMessage({ groupId, userId: author.id, body: body.data });
  // Sending ends "typing…" at once instead of waiting for the row to go stale.
  await clearTyping(groupId, author.id);

  return { ok: true, data: toView(row, author) };
}

/** Members of a group, for members only. */
export async function getMembers(groupId: string, userId: string): Promise<ChatResult<GroupMember[]>> {
  if (!(await isMember(groupId, userId))) return { ok: false, error: "Join this group to see its members." };
  return { ok: true, data: await listMembers(groupId) };
}

/** Search a group's messages (members only). Unsent messages never match. */
export async function searchGroupMessages(
  groupId: string,
  userId: string,
  rawQuery: unknown,
): Promise<ChatResult<ChatMessageView[]>> {
  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
  if (query.length < CHAT_LIMITS.SEARCH_MIN || query.length > CHAT_LIMITS.SEARCH_MAX) {
    return { ok: false, error: `Search for ${CHAT_LIMITS.SEARCH_MIN} to ${CHAT_LIMITS.SEARCH_MAX} characters.` };
  }
  if (!(await isMember(groupId, userId))) return { ok: false, error: "Join this group to search it." };
  return { ok: true, data: await searchMessagesUseCase(groupId, query, CHAT_LIMITS.SEARCH_RESULTS) };
}

/** Toggle the caller's reaction on a message of a group they belong to. */
/** Who to tell about a new reaction (the message's author), or null when nobody should be told. */
export type ReactionNotice = { authorId: string; groupId: string; messageId: string; body: string; reaction: ReactionKey };

export async function reactToMessage(
  messageId: string,
  userId: string,
  reaction: unknown,
): Promise<{
  result: ChatResult<{ messageId: string; reactions: Record<string, ReactionKey>; updatedAt: string }>;
  notice: ReactionNotice | null;
}> {
  const fail = (error: string) => ({ result: { ok: false as const, error }, notice: null });
  if (!isReactionKey(reaction)) return fail("Unknown reaction.");

  const message = await getMessage(messageId);
  if (!message || !(await isMember(message.groupId, userId))) return fail("Join this group to react to messages.");
  if (message.deletedAt) return fail("This message was unsent.");

  const row = await reactToMessageUseCase(messageId, userId, reaction);
  if (!row) return fail("This message was unsent.");
  const reactions = parseReactions(row.reactions);
  // Only a reaction that was added, by someone other than the author.
  const added = reactions[userId] === reaction;
  return {
    result: { ok: true, data: { messageId, reactions, updatedAt: row.updatedAt.toISOString() } },
    notice:
      added && message.userId !== userId
        ? { authorId: message.userId, groupId: message.groupId, messageId, body: message.body, reaction }
        : null,
  };
}

type MessageRow = {
  id: string;
  groupId: string;
  body: string;
  createdAt: Date;
  editedAt: Date | null;
  deletedAt: Date | null;
  updatedAt: Date;
  reactions: unknown;
};

function toView(row: MessageRow, author: { id: string; name: string }): ChatMessageView {
  return {
    id: row.id,
    groupId: row.groupId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
    deletedAt: row.deletedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
    reactions: parseReactions(row.reactions),
    author,
  };
}

function validateBody(rawBody: string): ChatResult<string> {
  const body = rawBody.trim();
  if (!body) return { ok: false, error: "Message is empty." };
  if (body.length > CHAT_LIMITS.MESSAGE_MAX) {
    return { ok: false, error: `Messages are limited to ${CHAT_LIMITS.MESSAGE_MAX} characters.` };
  }
  return { ok: true, data: body };
}

/** Edit your own message (still a member, not unsent). The old text goes to its history. */
export async function editMessage(
  messageId: string,
  author: { id: string; name: string },
  rawBody: string,
): Promise<ChatResult<ChatMessageView>> {
  const body = validateBody(rawBody);
  if (!body.ok) return body;

  const message = await getMessage(messageId);
  if (!message || message.userId !== author.id) return { ok: false, error: "You can only edit your own messages." };
  if (message.deletedAt) return { ok: false, error: "This message was unsent." };
  if (!(await isMember(message.groupId, author.id))) return { ok: false, error: "Join this group to edit messages." };

  const row = await editMessageUseCase(messageId, author.id, body.data);
  if (!row) return { ok: false, error: "This message can no longer be edited." };
  return { ok: true, data: toView(row, author) };
}

/** Unsend your own message: everyone sees "Message unsent"; its text and history are erased. */
export async function unsendMessage(
  messageId: string,
  author: { id: string; name: string },
): Promise<ChatResult<ChatMessageView>> {
  const message = await getMessage(messageId);
  if (!message || message.userId !== author.id) return { ok: false, error: "You can only unsend your own messages." };
  if (message.deletedAt) return { ok: false, error: "This message was already unsent." };
  if (!(await isMember(message.groupId, author.id))) return { ok: false, error: "Join this group to unsend messages." };

  const row = await unsendMessageUseCase(messageId, author.id);
  if (!row) return { ok: false, error: "This message was already unsent." };
  return { ok: true, data: toView(row, author) };
}

/** Every version of a message, for any member of its group. */
export async function getMessageHistory(messageId: string, userId: string): Promise<ChatResult<MessageVersion[]>> {
  const message = await getMessage(messageId);
  if (!message || !(await isMember(message.groupId, userId))) return { ok: false, error: "Message not found." };
  if (message.deletedAt) return { ok: false, error: "This message was unsent." };
  return { ok: true, data: await listVersions(messageId) };
}

/** Start (refresh) or stop the user's typing indicator in a group they belong to. */
export async function updateTyping(groupId: string, userId: string, typing: boolean): Promise<ChatResult> {
  if (!typing) {
    await clearTyping(groupId, userId);
    return { ok: true, data: undefined };
  }
  if (!(await isMember(groupId, userId))) return { ok: false, error: "Join this group first." };
  await setTyping(groupId, userId);
  return { ok: true, data: undefined };
}

/** Seal a group's live messages, typing or reads query for a member; null when Realtime isn't configured. */
export async function sealLive(
  groupId: string,
  userId: string,
  kind: LiveKind,
): Promise<ChatResult<LiveSeal<LiveMessageRow> | LiveSeal<TypingRow> | LiveSeal<ReadRow> | null>> {
  if (!isRealtimeConfigured()) return { ok: true, data: null };
  if (!(await isMember(groupId, userId))) {
    return { ok: false, error: "Join this group to read its messages." };
  }
  return {
    ok: true,
    data:
      kind === "typing"
        ? await sealLiveQuery(liveTypingQuery(groupId, userId))
        : kind === "reads"
          ? await sealLiveQuery(liveReadsQuery(groupId, userId))
        : await sealLiveQuery(liveMessagesQuery(groupId, userId)),
  };
}

/** The member has seen the group up to this message (read receipts). */
export async function markGroupRead(groupId: string, userId: string, messageId: unknown): Promise<ChatResult> {
  if (typeof messageId !== "string" || messageId.length === 0 || messageId.length > 36) {
    return { ok: false, error: "Invalid request." };
  }
  await markRead(groupId, userId, messageId);
  return { ok: true, data: undefined };
}

/** How far the other members have read: polling fallback for the live reads query. */
export async function getReads(groupId: string, userId: string): Promise<ChatResult<ReadRow[]>> {
  if (!(await isMember(groupId, userId))) return { ok: false, error: "Join this group to read its messages." };
  return { ok: true, data: await listReads(groupId, userId) };
}
