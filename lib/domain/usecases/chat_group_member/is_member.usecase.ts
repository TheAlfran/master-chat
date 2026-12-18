import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { chatGroupMember } from "@/database/schema";

export async function isMember(groupId: string, userId: string): Promise<boolean> {
  const rows = await database
    .select({ userId: chatGroupMember.userId })
    .from(chatGroupMember)
    .where(and(eq(chatGroupMember.groupId, groupId), eq(chatGroupMember.userId, userId)))
    .limit(1);
  return rows.length > 0;
}
