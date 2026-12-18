"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { subscribePushAction, unsubscribePushAction } from "@/lib/domain/actions/push.actions";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function keysMatch(sub: PushSubscription) {
  const current = sub.options.applicationServerKey;
  if (!current || !VAPID_PUBLIC_KEY) return false;
  const expected = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
  const actual = new Uint8Array(current);
  return actual.length === expected.length && actual.every((byte, i) => byte === expected[i]);
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function isPushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

const noopSubscribe = () => () => {};

/** Registers the service worker; returns the current subscription if it still matches our key. */
async function loadSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const sub = await registration.pushManager.getSubscription();
  if (sub && !keysMatch(sub)) {
    await sub.unsubscribe();
    return null;
  }
  return sub;
}

export function useNotificationToggle() {
  const supported = useSyncExternalStore(noopSubscribe, isPushSupported, () => false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;

    loadSubscription()
      .then(async (sub) => {
        if (cancelled) return;
        setSubscription(sub);
        // Re-save so the server knows this browser even after a database reset.
        if (sub) await subscribePushAction(sub.toJSON());
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, "Notifications are unavailable."));
      });

    return () => {
      cancelled = true;
    };
  }, [supported]);

  async function enable() {
    if (!VAPID_PUBLIC_KEY) {
      setError("Push is not configured (NEXT_PUBLIC_VAPID_PUBLIC_KEY missing).");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setError("Notifications are blocked. Allow them in your browser's site settings.");
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    const sub = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });

    const result = await subscribePushAction(sub.toJSON());
    if (!result.ok) {
      await sub.unsubscribe();
      setError(result.error);
      return;
    }
    setSubscription(sub);
  }

  async function disable() {
    if (!subscription) return;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    setSubscription(null);
    await unsubscribePushAction(endpoint);
  }

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await (subscription ? disable() : enable());
    } catch (err) {
      setError(errorMessage(err, "Could not change notifications."));
    } finally {
      setBusy(false);
    }
  }

  return { supported, enabled: Boolean(subscription), busy, error, toggle };
}
