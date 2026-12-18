import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatGroupMember } from "@/database/schema";

/** Members of a group who haven't muted it right now: the ones to send push notifications to. */
export async function listUnmutedMemberIds(groupId: string): Promise<string[]> {
  const rows = await database
    .select({ userId: chatGroupMember.userId })
    .from(chatGroupMember)
    .where(
      and(
        eq(chatGroupMember.groupId, groupId),
        or(isNull(chatGroupMember.mutedUntil), lte(chatGroupMember.mutedUntil, sql`now()`)),
      ),
    );
  return rows.map((row) => row.userId);
}
