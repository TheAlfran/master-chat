import * as webpush from "web-push";
import type { PushPayload, PushResult, PushSubscriptionInput } from "@/lib/entities/push.type";

function configureVapid(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:admin@example.com", publicKey, privateKey);
  return true;
}

export type SendPushOutcome = PushResult & { expired?: boolean };

/** Sends one push. `expired` means the browser dropped the subscription (404/410). */
export async function sendPush(sub: PushSubscriptionInput, payload: PushPayload): Promise<SendPushOutcome> {
  if (!configureVapid()) {
    return { ok: false, error: "VAPID keys are not configured." };
  }

  try {
    await webpush.sendNotification(sub, JSON.stringify(payload));
    return { ok: true };
  } catch (error) {
    if (error instanceof webpush.WebPushError) {
      const expired = error.statusCode === 404 || error.statusCode === 410;
      return { ok: false, expired, error: `Push service error ${error.statusCode}` };
    }
    return { ok: false, error: error instanceof Error ? error.message : "Push failed." };
  }
}
