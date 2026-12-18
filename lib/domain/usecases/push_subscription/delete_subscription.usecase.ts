import { and, eq } from "drizzle-orm";
import { database } from "@/database";
import { pushSubscription } from "@/database/schema";

/** Deletes a subscription by endpoint; with `userId`, only if that user owns it. */
export async function deleteSubscription(endpoint: string, userId?: string): Promise<void> {
  const where = userId
    ? and(eq(pushSubscription.endpoint, endpoint), eq(pushSubscription.userId, userId))
    : eq(pushSubscription.endpoint, endpoint);
  await database.delete(pushSubscription).where(where);
}
