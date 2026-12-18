import { database } from "@/database";
import { chatMessage } from "@/database/schema";
import type { SendMessageInput } from "@/lib/entities/chat.type";

export async function createMessage({ groupId, userId, body }: SendMessageInput) {
  const [row] = await database
    .insert(chatMessage)
    .values({ id: crypto.randomUUID(), groupId, userId, body })
    .returning();
  return row;
}
