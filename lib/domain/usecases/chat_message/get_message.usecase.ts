import { eq } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage } from "@/database/schema";

/** The fields needed to authorize an edit, unsend, history read or reaction; null if it doesn't exist. */
export async function getMessage(messageId: string) {
  const [row] = await database
    .select({
      id: chatMessage.id,
      groupId: chatMessage.groupId,
      userId: chatMessage.userId,
      body: chatMessage.body,
      deletedAt: chatMessage.deletedAt,
    })
    .from(chatMessage)
    .where(eq(chatMessage.id, messageId))
    .limit(1);
  return row ?? null;
}
