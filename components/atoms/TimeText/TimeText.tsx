"use client";

import { useSyncExternalStore } from "react";
import { formatClockTime, formatMessageTime, formatMonthYear, formatRelativeTime } from "@/lib/utils/format-time";

type TimeTextProps = {
  /** ISO timestamp. */
  iso: string;
  /** `clock` → "3:04 PM"; `relative` → time today, weekday this week, else "Dec 3"; `message` → clock time, with the weekday or date when not today; `month` → "December 2026". */
  format?: "clock" | "relative" | "message" | "month";
  className?: string;
};

const subscribe = () => () => {};

const FORMATTERS = {
  clock: formatClockTime,
  relative: formatRelativeTime,
  message: formatMessageTime,
  month: formatMonthYear,
} satisfies Record<NonNullable<TimeTextProps["format"]>, (iso: string) => string>;

/**
 * A time in the viewer's locale and time zone. The server can't know either, so it renders
 * an empty `<time>` and the browser fills it in right after hydration — no mismatch.
 * Always use this instead of calling the formatters in a rendered component.
 */
export function TimeText({ iso, format = "clock", className }: TimeTextProps) {
  const text = useSyncExternalStore(
    subscribe,
    () => FORMATTERS[format](iso),
    () => "",
  );

  return (
    <time dateTime={iso} className={["tabular-nums", className].filter(Boolean).join(" ")}>
      {text}
    </time>
  );
}
