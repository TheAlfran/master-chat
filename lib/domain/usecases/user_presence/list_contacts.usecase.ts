import { sql } from "drizzle-orm";
import { database } from "@/database";
import { CHAT_LIMITS, type Contact } from "@/lib/entities/chat.type";

/**
 * Everyone who shares a group with the user, most recently active first. "How long ago" is
 * measured on Postgres' clock, so a browser or server with a wrong clock can't skew it.
 */
export async function listContacts(userId: string): Promise<Contact[]> {
  const result = await database.execute<{ id: string; name: string; seconds_ago: number | null }>(sql`
    SELECT u.id, u.name, floor(extract(epoch FROM now() - p.last_seen_at))::int AS seconds_ago
    FROM "user" u
    LEFT JOIN user_presence p ON p.user_id = u.id
    WHERE u.id <> ${userId} AND EXISTS (
      SELECT 1 FROM chat_group_member other
      INNER JOIN chat_group_member mine ON mine.group_id = other.group_id AND mine.user_id = ${userId}
      WHERE other.user_id = u.id)
    ORDER BY p.last_seen_at DESC NULLS LAST, u.name
    LIMIT ${CHAT_LIMITS.CONTACTS_MAX}`);

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    secondsAgo: row.seconds_ago === null ? null : Number(row.seconds_ago),
  }));
}
