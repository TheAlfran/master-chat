import { eq } from "drizzle-orm";
import { database } from "@/database";
import { chatGroup } from "@/database/schema";

export async function groupExists(groupId: string): Promise<boolean> {
  const rows = await database.select({ id: chatGroup.id }).from(chatGroup).where(eq(chatGroup.id, groupId)).limit(1);
  return rows.length > 0;
}
