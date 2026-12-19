import { rawSql } from "@neon/realtime/server";
import type { ReadRow } from "@/lib/entities/chat.type";

/** Live query: how far the other members of a group the user belongs to have received and read. */
export function liveReadsQuery(groupId: string, userId: string) {
  return rawSql<ReadRow>(
    `SELECT reader.user_id, "user".name AS user_name, reader.last_read_at, reader.last_delivered_at
     FROM chat_group_member reader
     INNER JOIN chat_group_member me ON me.group_id = reader.group_id AND me.user_id = $2
     INNER JOIN "user" ON "user".id = reader.user_id
     WHERE reader.group_id = $1 AND reader.user_id <> $2 AND reader.last_delivered_at IS NOT NULL`,
    [groupId, userId],
  );
}
