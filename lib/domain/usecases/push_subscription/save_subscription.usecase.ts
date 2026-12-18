import { database } from "@/database";
import { pushSubscription } from "@/database/schema";
import type { PushSubscriptionInput } from "@/lib/entities/push.type";

/** Stores a browser subscription for a user; re-subscribing the same endpoint moves it. */
export async function saveSubscription(userId: string, sub: PushSubscriptionInput): Promise<void> {
  await database
    .insert(pushSubscription)
    .values({
      id: crypto.randomUUID(),
      userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    })
    .onConflictDoUpdate({
      target: pushSubscription.endpoint,
      set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    });
}
