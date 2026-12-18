import { asc, eq } from "drizzle-orm";
import { database } from "@/database";
import { chatGroupMember, user } from "@/database/schema";
import type { GroupMember } from "@/lib/entities/chat.type";

/** Everyone in a group, by name. */
export async function listMembers(groupId: string): Promise<GroupMember[]> {
  const rows = await database
    .select({ id: user.id, name: user.name, joinedAt: chatGroupMember.joinedAt })
    .from(chatGroupMember)
    .innerJoin(user, eq(user.id, chatGroupMember.userId))
    .where(eq(chatGroupMember.groupId, groupId))
    .orderBy(asc(user.name));
  return rows.map((row) => ({ ...row, joinedAt: row.joinedAt.toISOString() }));
}
