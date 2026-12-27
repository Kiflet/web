import type { Language } from "@/lib/i18n/language";

export interface Reader {
  language: Language;
  // The company's time zone.
  timeZone?: string;
}

const ADDIS = "Africa/Addis_Ababa";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function dayNumber(at: Date, timeZone: string): number {
  // en-CA writes the date as 2026-12-24.
  return Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone }).format(at));
}

export function clock(at: Date, { language, timeZone = ADDIS }: Reader): string {
  return new Intl.DateTimeFormat(language, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
}

// "1 Jan 2027".
export function day(at: Date, { language, timeZone = ADDIS }: Reader): string {
  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : language, {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(at);
}

// A day without a time, as the API writes it: "2027-01-01".
export function calendarDay(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" })
    .format(new Date(date))
    .replace(",", "");
}

// "today 18:30", "tomorrow 09:00", "Fri 1 Jan 09:00".
export function dayAndTime(at: Date, now: Date, reader: Reader): string {
  const { language, timeZone = ADDIS } = reader;
  const away = Math.round((dayNumber(at, timeZone) - dayNumber(now, timeZone)) / DAY);
  const date =
    Math.abs(away) <= 1
      ? new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(away, "day")
      : new Intl.DateTimeFormat(language === "en" ? "en-GB" : language, {
          timeZone,
          weekday: "short",
          day: "numeric",
          month: "short",
        })
          .format(at)
          .replace(",", "");
  return `${date} ${clock(at, reader)}`;
}

// How long before now, as one number: minutes, then hours, then days.
export function since(
  at: Date,
  now: Date,
): { unit: "now" | "minutes" | "hours" | "days"; count: number } {
  const passed = Math.max(0, now.getTime() - at.getTime());
  if (passed < MINUTE) return { unit: "now", count: 0 };
  if (passed < 60 * MINUTE)
    return { unit: "minutes", count: Math.floor(passed / MINUTE) };
  if (passed < DAY) return { unit: "hours", count: Math.floor(passed / (60 * MINUTE)) };
  return { unit: "days", count: Math.floor(passed / DAY) };
}

// The dashboard's words for it.
export function ago(at: Date, now: Date): string {
  const { unit, count } = since(at, now);
  if (unit === "now") return "just now";
  if (unit === "minutes") return `${count} min ago`;
  if (unit === "hours") return `${count} h ago`;
  return count === 1 ? "yesterday" : `${count} days ago`;
}

// How long after it was due: "20 min late".
export function lateBy(due: Date, now: Date): string {
  const { unit, count } = since(due, now);
  if (unit === "now") return "late";
  if (unit === "minutes") return `${count} min late`;
  if (unit === "hours") return `${count} h late`;
  return `${count} ${count === 1 ? "day" : "days"} late`;
}

// How long something takes or has taken, roughly: "15 s", "5 min", "2 h", "3 days".
export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  if (seconds < 60 * 60) return `${Math.round(seconds / 60)} min`;
  if (seconds < 48 * 60 * 60) return `${Math.round(seconds / 60 / 60)} h`;
  return `${Math.round(seconds / 24 / 60 / 60)} days`;
}

export function capitalised(words: string): string {
  return words.charAt(0).toLocaleUpperCase() + words.slice(1);
}
