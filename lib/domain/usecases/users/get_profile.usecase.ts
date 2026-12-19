import { and, asc, eq, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatGroup, chatGroupMember, user } from "@/database/schema";
import type { UserProfile } from "@/lib/entities/users.type";

/** `userId`'s profile as `viewerId` sees it, or null when there is no such user. */
export async function getProfile(userId: string, viewerId: string): Promise<UserProfile | null> {
  const [row] = await database
    .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!row) return null;

  const sharedGroups = await database
    .select({ id: chatGroup.id, name: chatGroup.name })
    .from(chatGroup)
    .innerJoin(chatGroupMember, and(eq(chatGroupMember.groupId, chatGroup.id), eq(chatGroupMember.userId, userId)))
    .where(sql`exists(select 1 from chat_group_member v where v.group_id = ${chatGroup.id} and v.user_id = ${viewerId})`)
    .orderBy(asc(chatGroup.name));

  const isSelf = userId === viewerId;
  return {
    id: row.id,
    name: row.name,
    joinedAt: row.createdAt.toISOString(),
    email: isSelf ? row.email : null,
    isSelf,
    sharedGroups,
  };
}
