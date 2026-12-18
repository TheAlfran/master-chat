import { and, eq, isNull, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage } from "@/database/schema";

/**
 * Toggle `userId`'s reaction on a message in one atomic update: the same reaction again
 * removes it, a different one replaces it. Returns the new reactions, or null when the
 * message doesn't exist or was unsent.
 */
export async function reactToMessage(messageId: string, userId: string, reaction: string) {
  // Every CASE reads the row as it was before this update, so they all agree on "removing".
  // coalesce: with no reaction yet the comparison is NULL, and NOT NULL would be NULL too.
  const removing = sql`coalesce(${chatMessage.reactions} ->> ${userId}::text = ${reaction}::text, false)`;
  const [row] = await database
    .update(chatMessage)
    .set({
      reactions: sql`CASE WHEN ${removing}
        THEN ${chatMessage.reactions} - ${userId}::text
        ELSE ${chatMessage.reactions} || jsonb_build_object(${userId}::text, ${reaction}::text) END`,
      // Adding: this user is the latest reactor. Removing their own latest reaction: clear it.
      lastReactedBy: sql`CASE WHEN NOT ${removing} THEN ${userId}::varchar
        WHEN ${chatMessage.lastReactedBy} = ${userId} THEN NULL ELSE ${chatMessage.lastReactedBy} END`,
      lastReactedAt: sql`CASE WHEN NOT ${removing} THEN now()
        WHEN ${chatMessage.lastReactedBy} = ${userId} THEN NULL ELSE ${chatMessage.lastReactedAt} END`,
      updatedAt: sql`now()`,
    })
    .where(and(eq(chatMessage.id, messageId), isNull(chatMessage.deletedAt)))
    .returning({ reactions: chatMessage.reactions, updatedAt: chatMessage.updatedAt });
  return row ?? null;
}
