import { database } from "@/database";
import { chatGroupMember } from "@/database/schema";

export async function joinGroup(groupId: string, userId: string): Promise<void> {
  await database.insert(chatGroupMember).values({ groupId, userId }).onConflictDoNothing();
}
