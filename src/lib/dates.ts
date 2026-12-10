/**
 * Dates and times as screens show them, in the phone's locale and time zone.
 * Pure: `now` is passed in so tests don't depend on the clock.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "Today", "Yesterday", or a short date like "Fri 5 Dec" (with the year if it isn't this year). */
export function formatDay(value: string | Date, now: Date, locale?: string): string {
  const date = new Date(value);
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  return date.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

/**
 * "Sun, Dec 6" in the phone's locale. For another year, "Dec 6, 2025": the
 * year replaces the weekday so the line still fits beside the rounds pill.
 */
export function formatShortDate(value: string | Date, now: Date, locale?: string): string {
  const date = new Date(value);
  const thisYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(locale, {
    weekday: thisYear ? "short" : undefined,
    month: "short",
    day: "numeric",
    year: thisYear ? undefined : "numeric",
  });
}

/** "6:42 pm" (or "18:42", depending on the phone's locale). */
export function formatTime(value: string | Date, locale?: string): string {
  return new Date(value).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

/** "Friday 5 December", for page greetings. */
export function formatLongDate(date: Date, locale?: string): string {
  return date.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
}
