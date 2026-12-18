"use client";

import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { useNotificationToggle } from "./notificationToggle.hooks";

/** Bell button that turns new-message push notifications on or off for this browser. */
export function NotificationToggle() {
  const { supported, enabled, busy, error, toggle } = useNotificationToggle();

  if (!supported) return null;

  const label = enabled ? "Turn off notifications" : "Turn on notifications";

  return (
    <Button
      variant="ghost"
      size="square-sm"
      onClick={toggle}
      disabled={busy}
      aria-label={label}
      aria-pressed={enabled}
      title={error ?? label}
      className={error ? "text-secondary" : enabled ? "text-primary" : undefined}
    >
      <Icon name={enabled ? "bell" : "bell-off"} />
    </Button>
  );
}
