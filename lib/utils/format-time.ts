const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const dateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

/** "3:04 PM" today, "Mon" this week, "Dec 3" otherwise. */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  if (date.getTime() >= startOfToday) return timeFmt.format(date);
  if (now.getTime() - date.getTime() < 6 * 24 * 60 * 60 * 1000) return weekdayFmt.format(date);
  return dateFmt.format(date);
}

export function formatClockTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}
