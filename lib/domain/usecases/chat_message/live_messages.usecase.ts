import { rawSql } from "@neon/realtime/server";
import { CHAT_LIMITS, type LiveMessageRow } from "@/lib/entities/chat.type";

/**
 * Live query for a group's latest messages, newest first.
 *
 * The join through `chat_group_member` is part of the live query, so a user who
 * leaves the group stops receiving its messages at once. Both ids come from the
 * server (session + validated input) and are bound as parameters, never interpolated.
 */
export function liveMessagesQuery(groupId: string, userId: string) {
  return rawSql<LiveMessageRow>(
    `SELECT chat_message.id, chat_message.group_id, chat_message.body, chat_message.created_at,
       chat_message.edited_at, chat_message.deleted_at, chat_message.updated_at, chat_message.reactions,
       "user".id AS author_id, "user".name AS author_name
     FROM chat_message
     INNER JOIN chat_group_member
       ON chat_group_member.group_id = chat_message.group_id AND chat_group_member.user_id = $2
     INNER JOIN "user" ON "user".id = chat_message.user_id
     WHERE chat_message.group_id = $1
     ORDER BY chat_message.created_at DESC, chat_message.id DESC
     LIMIT ${CHAT_LIMITS.MESSAGE_PAGE}`,
    [groupId, userId],
  );
}
