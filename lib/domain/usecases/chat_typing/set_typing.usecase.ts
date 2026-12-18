import { and, eq, sql } from "drizzle-orm";
import { database } from "@/database";
import { chatTyping } from "@/database/schema";

/** Mark the user as typing in the group now (insert or refresh the row). */
export async function setTyping(groupId: string, userId: string) {
  await database
    .insert(chatTyping)
    .values({ groupId, userId })
    .onConflictDoUpdate({ target: [chatTyping.groupId, chatTyping.userId], set: { updatedAt: sql`now()` } });
}

/** The user stopped typing (sent, cleared the box, or left). */
export async function clearTyping(groupId: string, userId: string) {
  await database.delete(chatTyping).where(and(eq(chatTyping.groupId, groupId), eq(chatTyping.userId, userId)));
}
