import { and, eq, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatGroupMember } from "@/database/schema";
import { MUTED_FOREVER_YEAR } from "@/lib/entities/chat.type";

const member = (groupId: string, userId: string) =>
  and(eq(chatGroupMember.groupId, groupId), eq(chatGroupMember.userId, userId));

/** Archive (now) or unarchive the chat for this member. False when they aren't a member. */
export async function setArchived(groupId: string, userId: string, archived: boolean): Promise<boolean> {
  const rows = await database
    .update(chatGroupMember)
    .set({ archivedAt: archived ? sql`now()` : null })
    .where(member(groupId, userId))
    .returning({ groupId: chatGroupMember.groupId });
  return rows.length > 0;
}

/**
 * Mute for `minutes` from now (Postgres time), until unmuted (`minutes: null`), or unmute
 * (`"unmute"`). False when they aren't a member.
 */
export async function setMuted(groupId: string, userId: string, minutes: number | null | "unmute"): Promise<boolean> {
  const mutedUntil =
    minutes === "unmute"
      ? null
      : minutes === null
        ? sql`make_timestamptz(${MUTED_FOREVER_YEAR}, 12, 31, 0, 0, 0, 'UTC')`
        : sql`now() + make_interval(mins => ${minutes})`;
  const rows = await database
    .update(chatGroupMember)
    .set({ mutedUntil })
    .where(member(groupId, userId))
    .returning({ groupId: chatGroupMember.groupId });
  return rows.length > 0;
}
