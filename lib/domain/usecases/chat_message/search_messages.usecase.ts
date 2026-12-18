import { and, desc, eq, ilike, isNull } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage, user } from "@/database/schema";
import { type ChatMessageView, parseReactions } from "@/lib/entities/chat.type";

const iso = (date: Date | null) => (date ? date.toISOString() : null);

/**
 * Messages in a group whose text contains `query` (case-insensitive), newest first.
 * shortcut: ILIKE scans the group's messages; add a trigram index if groups get huge.
 */
export async function searchMessages(groupId: string, query: string, limit: number): Promise<ChatMessageView[]> {
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await database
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
    .where(and(eq(chatMessage.groupId, groupId), isNull(chatMessage.deletedAt), ilike(chatMessage.body, pattern)))
    .orderBy(desc(chatMessage.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    editedAt: iso(row.editedAt),
    deletedAt: iso(row.deletedAt),
    updatedAt: row.updatedAt.toISOString(),
    reactions: parseReactions(row.reactions),
    author: { id: row.authorId, name: row.authorName },
  }));
}
