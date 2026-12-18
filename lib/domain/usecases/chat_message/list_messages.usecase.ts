import { and, asc, desc, eq, gt, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage, user } from "@/database/schema";
import { CHAT_LIMITS, type ChatMessageView, type OlderMessagesPage, parseReactions } from "@/lib/entities/chat.type";

const iso = (date: Date | null) => (date ? date.toISOString() : null);

/**
 * Messages for a group, oldest first. With `after`, only messages created, edited or
 * unsent since then (used for polling); without it, the latest page.
 */
export async function listMessages(groupId: string, after?: Date): Promise<ChatMessageView[]> {
  const where = after
    ? and(eq(chatMessage.groupId, groupId), gt(chatMessage.updatedAt, after))
    : eq(chatMessage.groupId, groupId);

  const rows = await selectMessages()
    .where(where)
    .orderBy(...(after ? [asc(chatMessage.updatedAt)] : [desc(chatMessage.createdAt), desc(chatMessage.id)]))
    .limit(CHAT_LIMITS.MESSAGE_PAGE);

  return (after ? rows : rows.reverse()).map(toView);
}

/**
 * The page of messages just before `beforeId` (same order as the live query: created_at, then id),
 * oldest first. Keyset paging, so new messages arriving meanwhile don't shift pages.
 */
export async function listOlderMessages(groupId: string, beforeId: string): Promise<OlderMessagesPage> {
  const rows = await selectMessages()
    .where(
      and(
        eq(chatMessage.groupId, groupId),
        sql`(${chatMessage.createdAt}, ${chatMessage.id}) < (select c.created_at, c.id from chat_message c where c.id = ${beforeId} and c.group_id = ${groupId})`,
      ),
    )
    .orderBy(desc(chatMessage.createdAt), desc(chatMessage.id))
    .limit(CHAT_LIMITS.MESSAGE_PAGE + 1);

  // One extra row tells whether another page exists.
  const hasMore = rows.length > CHAT_LIMITS.MESSAGE_PAGE;
  return { messages: rows.slice(0, CHAT_LIMITS.MESSAGE_PAGE).reverse().map(toView), hasMore };
}

function selectMessages() {
  return database
    .select({
      id: chatMessage.id,
      groupId: chatMessage.groupId,
      body: chatMessage.body,
      createdAt: chatMessage.createdAt,
      editedAt: chatMessage.editedAt,
      deletedAt: chatMessage.deletedAt,
      updatedAt: chatMessage.updatedAt,
      reactions: chatMessage.reactions,
      authorId: user.id,
      authorName: user.name,
    })
    .from(chatMessage)
    .innerJoin(user, eq(user.id, chatMessage.userId))
    .$dynamic();
}

type MessageRow = Awaited<ReturnType<ReturnType<typeof selectMessages>["execute"]>>[number];

function toView(row: MessageRow): ChatMessageView {
  return {
    id: row.id,
    groupId: row.groupId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    editedAt: iso(row.editedAt),
    deletedAt: iso(row.deletedAt),
    updatedAt: row.updatedAt.toISOString(),
    reactions: parseReactions(row.reactions),
    author: { id: row.authorId, name: row.authorName },
  };
}
