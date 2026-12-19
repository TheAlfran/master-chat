const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const dateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const monthYearFmt = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

/** Today, within the last 6 days, or older. */
function dayBucket(date: Date, now: Date): "today" | "week" | "older" {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (date.getTime() >= startOfToday) return "today";
  return now.getTime() - date.getTime() < 6 * 24 * 60 * 60 * 1000 ? "week" : "older";
}

/** "3:04 PM" today, "Mon" this week, "Dec 3" otherwise. */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const bucket = dayBucket(date, now);
  return bucket === "today" ? timeFmt.format(date) : bucket === "week" ? weekdayFmt.format(date) : dateFmt.format(date);
}

export function formatClockTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}

/** Message tooltip: "3:04 PM" today, "Mon 3:04 PM" this week, "Dec 3, 3:04 PM" before that. */
export function formatMessageTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const time = timeFmt.format(date);
  const bucket = dayBucket(date, now);
  return bucket === "today" ? time : bucket === "week" ? `${weekdayFmt.format(date)} ${time}` : `${dateFmt.format(date)}, ${time}`;
}

/** "December 2026": when someone joined. */
export function formatMonthYear(iso: string): string {
  return monthYearFmt.format(new Date(iso));
}
