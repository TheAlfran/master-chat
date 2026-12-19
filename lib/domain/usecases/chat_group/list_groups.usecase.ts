import { desc, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatGroup } from "@/database/schema";
import { type ChatGroupSummary, isReactionKey, lastActivityAt } from "@/lib/entities/chat.type";

/**
 * All groups with member count, the caller's membership, and the latest message.
 * Subqueries reference `chat_group.id` explicitly: Drizzle renders `${chatGroup.id}` as a bare
 * "id", which would resolve to the subquery's own id column.
 */
export async function listGroups(userId: string): Promise<ChatGroupSummary[]> {
  const rows = await database
    .select({
      id: chatGroup.id,
      name: chatGroup.name,
      memberCount: sql<number>`(select count(*)::int from chat_group_member m where m.group_id = chat_group.id)`,
      isMember: sql<boolean>`exists(select 1 from chat_group_member m where m.group_id = chat_group.id and m.user_id = ${userId})`,
      // Archived until a message newer than the archive arrives (like Messenger).
      archived: sql<boolean>`exists(select 1 from chat_group_member m where m.group_id = chat_group.id and m.user_id = ${userId}
        and m.archived_at is not null
        and m.archived_at >= coalesce((select max(cm.created_at) from chat_message cm where cm.group_id = chat_group.id), '-infinity'))`,
      mutedUntil: sql<string | null>`(select to_char(m.muted_until at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from chat_group_member m
        where m.group_id = chat_group.id and m.user_id = ${userId} and m.muted_until > now())`,
      lastBody: sql<string | null>`(select cm.body from chat_message cm where cm.group_id = chat_group.id order by cm.created_at desc limit 1)`,
      lastAuthor: sql<string | null>`(select u.name from chat_message cm join "user" u on u.id = cm.user_id where cm.group_id = chat_group.id order by cm.created_at desc limit 1)`,
      lastUnsent: sql<boolean | null>`(select cm.deleted_at is not null from chat_message cm where cm.group_id = chat_group.id order by cm.created_at desc limit 1)`,
      // shortcut: scans this user's messages in the group per row; add an index on (group_id, user_id, last_reacted_at) if lists get slow.
      lastReaction: sql<{ reactorName: string; reaction: string; body: string; at: string } | null>`(select json_build_object(
          'reactorName', u.name, 'reaction', cm.reactions ->> cm.last_reacted_by, 'body', cm.body,
          'at', to_char(cm.last_reacted_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
        from chat_message cm join "user" u on u.id = cm.last_reacted_by
        where cm.group_id = chat_group.id and cm.user_id = ${userId} and cm.last_reacted_by <> ${userId} and cm.deleted_at is null
        order by cm.last_reacted_at desc limit 1)`,
      // Others' messages since you last read the chat (or since you joined, before your first read).
      unreadCount: sql<number>`(select count(*)::int from chat_message cm
        join chat_group_member m on m.group_id = cm.group_id and m.user_id = ${userId}
        where cm.group_id = chat_group.id and cm.user_id <> ${userId} and cm.deleted_at is null
          and cm.created_at > coalesce(m.last_read_at, m.joined_at))`,
      lastAt: sql<string | null>`(select to_char(cm.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') from chat_message cm where cm.group_id = chat_group.id order by cm.created_at desc limit 1)`,
    })
    .from(chatGroup)
    .orderBy(desc(chatGroup.createdAt));

  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      memberCount: Number(row.memberCount),
      isMember: Boolean(row.isMember),
      archived: Boolean(row.archived),
      mutedUntil: row.mutedUntil,
      unreadCount: Number(row.unreadCount),
      lastMessage:
        row.lastBody !== null && row.lastAt !== null
          ? {
              body: row.lastBody,
              authorName: row.lastAuthor ?? "Unknown",
              createdAt: row.lastAt,
              unsent: Boolean(row.lastUnsent),
            }
          : null,
      lastReaction:
        row.lastReaction && isReactionKey(row.lastReaction.reaction)
          ? { ...row.lastReaction, reaction: row.lastReaction.reaction }
          : null,
    }))
    .sort((a, b) => lastActivityAt(b).localeCompare(lastActivityAt(a)));
}
