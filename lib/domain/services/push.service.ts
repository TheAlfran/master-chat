import type { PushPayload, PushResult, PushSubscriptionInput } from "@/lib/entities/push.type";
import { listUnmutedMemberIds } from "../usecases/chat_group_member/list_unmuted_member_ids.usecase";
import { deleteSubscription } from "../usecases/push_subscription/delete_subscription.usecase";
import { listSubscriptions } from "../usecases/push_subscription/list_subscriptions.usecase";
import { saveSubscription } from "../usecases/push_subscription/save_subscription.usecase";
import { sendPush } from "../usecases/push_subscription/send_push.usecase";

export function isValidSubscription(sub: unknown): sub is PushSubscriptionInput {
  if (!sub || typeof sub !== "object") return false;
  const { endpoint, keys } = sub as Partial<PushSubscriptionInput>;
  return (
    typeof endpoint === "string" &&
    endpoint.startsWith("https://") &&
    typeof keys?.p256dh === "string" &&
    typeof keys?.auth === "string"
  );
}

export async function subscribe(userId: string, sub: unknown): Promise<PushResult> {
  if (!isValidSubscription(sub)) return { ok: false, error: "Invalid push subscription." };
  if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    return { ok: false, error: "Push is not configured on the server (VAPID keys missing)." };
  }
  await saveSubscription(userId, sub);
  return { ok: true };
}

export async function unsubscribe(userId: string, endpoint: string): Promise<PushResult> {
  await deleteSubscription(endpoint, userId);
  return { ok: true };
}

/** Pushes to one member about something in a group, unless they muted it. */
export async function notifyMember(groupId: string, userId: string, payload: PushPayload): Promise<void> {
  if (!(await listUnmutedMemberIds(groupId)).includes(userId)) return;
  await sendToAll(await listSubscriptions([userId]), payload);
}

/** Pushes to every member of a group except the sender; prunes expired subscriptions. */
export async function notifyGroup(groupId: string, senderId: string, payload: PushPayload): Promise<void> {
  // Members who muted the group get nothing until the mute ends.
  const memberIds = (await listUnmutedMemberIds(groupId)).filter((id) => id !== senderId);
  await sendToAll(await listSubscriptions(memberIds), payload);
}

async function sendToAll(subscriptions: Awaited<ReturnType<typeof listSubscriptions>>, payload: PushPayload) {
  await Promise.all(
    subscriptions.map(async (sub) => {
      const outcome = await sendPush(sub, payload);
      if (!outcome.ok && outcome.expired) {
        await deleteSubscription(sub.endpoint);
      } else if (!outcome.ok) {
        console.error("[push]", outcome.error);
      }
    }),
  );
}
