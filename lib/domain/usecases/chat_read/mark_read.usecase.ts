import { sql } from "drizzle-orm";
import { database } from "@/database";

/**
 * The member has seen the group up to `messageId` (so it was delivered too). Only moves
 * forward, so an older tab can't pull a receipt back. Not a member, or the message isn't
 * in the group: no-op.
 */
export async function markRead(groupId: string, userId: string, messageId: string) {
  await database.execute(sql`
    UPDATE chat_group_member
    SET last_read_at = GREATEST(chat_group_member.last_read_at, m.created_at),
      last_delivered_at = GREATEST(chat_group_member.last_delivered_at, m.created_at)
    FROM chat_message m
    WHERE m.id = ${messageId} AND m.group_id = ${groupId}
      AND chat_group_member.group_id = ${groupId} AND chat_group_member.user_id = ${userId}
      -- Skip rows already past it: an unchanged write still wakes the live queries.
      AND (chat_group_member.last_read_at IS NULL OR chat_group_member.last_read_at < m.created_at)`);
}

/**
 * The user's app has fetched the chat list, so every group's latest message reached them.
 * Writes only rows that move, so repeated list polls don't churn the live queries.
 */
export async function markDelivered(userId: string) {
  await database.execute(sql`
    UPDATE chat_group_member m
    SET last_delivered_at = latest.created_at
    FROM chat_group_member mine
    -- Newest message per group: one index lookup each, not a scan of the whole history.
    CROSS JOIN LATERAL (
      SELECT cm.created_at FROM chat_message cm WHERE cm.group_id = mine.group_id ORDER BY cm.created_at DESC LIMIT 1
    ) latest
    WHERE mine.user_id = ${userId} AND m.group_id = mine.group_id AND m.user_id = mine.user_id
      AND (m.last_delivered_at IS NULL OR m.last_delivered_at < latest.created_at)`);
}
