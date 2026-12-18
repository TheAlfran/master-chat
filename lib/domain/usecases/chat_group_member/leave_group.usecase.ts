import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { chatGroupMember } from "@/database/schema";

export async function leaveGroup(groupId: string, userId: string): Promise<void> {
  await database
    .delete(chatGroupMember)
    .where(and(eq(chatGroupMember.groupId, groupId), eq(chatGroupMember.userId, userId)));
}
