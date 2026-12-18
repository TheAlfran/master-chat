import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage } from "@/database/schema";

/** True if this user sent this exact text to this group within the last `seconds` (Postgres time). */
export async function hasRecentDuplicate(groupId: string, userId: string, body: string, seconds: number) {
  const [row] = await database
    .select({ id: chatMessage.id })
    .from(chatMessage)
    .where(
      and(
        eq(chatMessage.groupId, groupId),
        gt(chatMessage.createdAt, sql`now() - make_interval(secs => ${seconds})`),
        eq(chatMessage.userId, userId),
        eq(chatMessage.body, body),
        isNull(chatMessage.deletedAt),
      ),
    )
    .limit(1);
  return Boolean(row);
}
