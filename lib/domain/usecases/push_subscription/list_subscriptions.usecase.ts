import { inArray } from "drizzle-orm";
import { database } from "@/database";
import { pushSubscription } from "@/database/schema";
import type { PushSubscriptionInput } from "@/lib/entities/push.type";

export async function listSubscriptions(userIds: string[]): Promise<PushSubscriptionInput[]> {
  if (userIds.length === 0) return [];

  const rows = await database
    .select()
    .from(pushSubscription)
    .where(inArray(pushSubscription.userId, userIds));

  return rows.map((row) => ({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }));
}
