import { and, eq, isNotNull, ne } from "drizzle-orm";
import { database } from "@/database";
import { chatGroupMember, user } from "@/database/schema";
import type { ReadRow } from "@/lib/entities/chat.type";

/** Receipts of the group's other members (polling fallback for `liveReadsQuery`). */
export async function listReads(groupId: string, userId: string): Promise<ReadRow[]> {
  return database
    .select({
      user_id: chatGroupMember.userId,
      user_name: user.name,
      last_read_at: chatGroupMember.lastReadAt,
      last_delivered_at: chatGroupMember.lastDeliveredAt,
    })
    .from(chatGroupMember)
    .innerJoin(user, eq(user.id, chatGroupMember.userId))
    .where(and(eq(chatGroupMember.groupId, groupId), ne(chatGroupMember.userId, userId), isNotNull(chatGroupMember.lastDeliveredAt)));
}
