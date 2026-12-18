"use client";

import { useSyncExternalStore } from "react";
import { formatClockTime, formatRelativeTime } from "@/lib/utils/format-time";

type TimeTextProps = {
  /** ISO timestamp. */
  iso: string;
  /** `clock` → "3:04 PM"; `relative` → time today, weekday this week, else "Dec 3". */
  format?: "clock" | "relative";
  className?: string;
};

const subscribe = () => () => {};

/**
 * A time in the viewer's locale and time zone. The server can't know either, so it renders
 * an empty `<time>` and the browser fills it in right after hydration — no mismatch.
 * Always use this instead of calling the formatters in a rendered component.
 */
export function TimeText({ iso, format = "clock", className }: TimeTextProps) {
  const text = useSyncExternalStore(
    subscribe,
    () => (format === "relative" ? formatRelativeTime(iso) : formatClockTime(iso)),
    () => "",
  );

  return (
    <time dateTime={iso} className={["tabular-nums", className].filter(Boolean).join(" ")}>
      {text}
    </time>
  );
}
