import { database } from "@/database";
import { chatGroup, chatGroupMember } from "@/database/schema";
import type { CreateGroupInput } from "@/lib/entities/chat.type";

/** Creates a group and adds its creator as the first member, atomically. */
export async function createGroup({ name, userId }: CreateGroupInput): Promise<{ id: string }> {
  const id = crypto.randomUUID();

  await database.transaction(async (tx) => {
    await tx.insert(chatGroup).values({ id, name, createdBy: userId });
    await tx.insert(chatGroupMember).values({ groupId: id, userId });
  });

  return { id };
}
