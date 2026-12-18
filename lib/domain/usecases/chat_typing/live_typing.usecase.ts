import { rawSql } from "@neon/realtime/server";
import type { TypingRow } from "@/lib/entities/chat.type";

/**
 * Live query: who else is typing in a group the user belongs to. Live queries can't use
 * now(), so stale rows are filtered in the browser by `updated_at` (on Neon's clock).
 */
export function liveTypingQuery(groupId: string, userId: string) {
  return rawSql<TypingRow>(
    `SELECT chat_typing.user_id, "user".name AS user_name, chat_typing.updated_at
     FROM chat_typing
     INNER JOIN chat_group_member
       ON chat_group_member.group_id = chat_typing.group_id AND chat_group_member.user_id = $2
     INNER JOIN "user" ON "user".id = chat_typing.user_id
     WHERE chat_typing.group_id = $1 AND chat_typing.user_id <> $2`,
    [groupId, userId],
  );
}
