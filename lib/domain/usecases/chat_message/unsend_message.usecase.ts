import { and, eq, isNull, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage, chatMessageEdit } from "@/database/schema";

/**
 * Unsend the author's own message: keep the row (so the thread shows "Message unsent")
 * but erase its text and every earlier version. Returns null when there is nothing to unsend.
 */
export async function unsendMessage(messageId: string, userId: string) {
  return database.transaction(async (tx) => {
    const [updated] = await tx
      .update(chatMessage)
      .set({ body: "", reactions: {}, deletedAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(chatMessage.id, messageId), eq(chatMessage.userId, userId), isNull(chatMessage.deletedAt)))
      .returning();
    if (!updated) return null;

    await tx.delete(chatMessageEdit).where(eq(chatMessageEdit.messageId, messageId));
    return updated;
  });
}
