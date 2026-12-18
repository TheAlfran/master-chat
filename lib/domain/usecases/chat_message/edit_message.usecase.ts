import { and, eq, isNull, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage, chatMessageEdit } from "@/database/schema";

/**
 * Replace the text of the author's own message and keep the old text as history.
 * Returns the updated row, the unchanged row when the text is the same, or null when the
 * message doesn't exist, isn't theirs, or was unsent. The row lock stops two edits racing.
 */
export async function editMessage(messageId: string, userId: string, body: string) {
  return database.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(chatMessage)
      .where(and(eq(chatMessage.id, messageId), eq(chatMessage.userId, userId), isNull(chatMessage.deletedAt)))
      .for("update");
    if (!current) return null;
    if (current.body === body) return current;

    await tx.insert(chatMessageEdit).values({
      id: crypto.randomUUID(),
      messageId,
      body: current.body,
      writtenAt: current.editedAt ?? current.createdAt,
    });

    const [updated] = await tx
      .update(chatMessage)
      .set({ body, editedAt: sql`now()`, updatedAt: sql`now()` })
      .where(eq(chatMessage.id, messageId))
      .returning();
    return updated;
  });
}
