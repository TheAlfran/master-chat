"use server";

import { auth } from "@/lib/domain/services/auth.service";
import { subscribe, unsubscribe } from "@/lib/domain/services/push.service";
import { checkRateLimit } from "@/lib/domain/services/rate-limit.service";
import { logAction } from "@/lib/domain/usecases/auth/log_action.usecase";
import type { PushResult } from "@/lib/entities/push.type";
import { hasPermission, USER_PERMISSION } from "@/lib/entities/users.type";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error.";
}

/** Saves this browser's push subscription for the signed-in user (AAA). */
export async function subscribePushAction(sub: unknown): Promise<PushResult> {
  const action = "push:subscribe";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: "Sign in to enable notifications." };
    }

    if (!hasPermission(userSession.user.role, USER_PERMISSION.CHAT_READ)) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Not authorized.", role: userSession.user.role });
      return { ok: false, error: "You are not authorized for this action." };
    }

    const limit = await checkRateLimit("PUSH_SUBSCRIPTION", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role });
      return limit;
    }

    const result = await subscribe(userSession.user.id, sub);

    await logAction({
      userId: userSession.user.id,
      action,
      success: result.ok,
      role: userSession.user.role,
      error: result.ok ? undefined : result.error,
    });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}

/** Removes this browser's subscription (AAA). */
export async function unsubscribePushAction(endpoint: string): Promise<PushResult> {
  const action = "push:unsubscribe";

  try {
    const userSession = await auth();
    if (!userSession || userSession.expired) {
      await logAction({ userId: "anonymous", action, success: false, error: "Authentication required." });
      return { ok: false, error: "Sign in to manage notifications." };
    }

    const limit = await checkRateLimit("PUSH_SUBSCRIPTION", userSession.user.id);
    if (!limit.ok) {
      await logAction({ userId: userSession.user.id, action, success: false, error: "Rate limited.", role: userSession.user.role });
      return limit;
    }

    const result = await unsubscribe(userSession.user.id, endpoint);

    await logAction({ userId: userSession.user.id, action, success: true, role: userSession.user.role });
    return result;
  } catch (error) {
    const message = getErrorMessage(error);
    await logAction({ userId: "unknown", action, success: false, error: message });
    return { ok: false, error: message };
  }
}
