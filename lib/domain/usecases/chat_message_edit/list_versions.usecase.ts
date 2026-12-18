import { asc, eq } from "drizzle-orm";
import { database } from "@/database";
import { chatMessage, chatMessageEdit } from "@/database/schema";
import type { MessageVersion } from "@/lib/entities/chat.type";

/** Every version of a message, oldest first, ending with the current text. */
export async function listVersions(messageId: string): Promise<MessageVersion[]> {
  const [edits, [current]] = await Promise.all([
    database
      .select({ body: chatMessageEdit.body, writtenAt: chatMessageEdit.writtenAt })
      .from(chatMessageEdit)
      .where(eq(chatMessageEdit.messageId, messageId))
      .orderBy(asc(chatMessageEdit.replacedAt)),
    database
      .select({ body: chatMessage.body, createdAt: chatMessage.createdAt, editedAt: chatMessage.editedAt })
      .from(chatMessage)
      .where(eq(chatMessage.id, messageId))
      .limit(1),
  ]);

  const versions = edits.map((edit) => ({ body: edit.body, writtenAt: edit.writtenAt.toISOString() }));
  if (current) {
    versions.push({ body: current.body, writtenAt: (current.editedAt ?? current.createdAt).toISOString() });
  }
  return versions;
}
