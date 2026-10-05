/** All scheduling is in Asia/Kolkata (UTC+05:30, no DST). Timestamps are stored in UTC. */
export const IST_OFFSET = "+05:30";

export function istDayBounds(isoDate: string): { start: Date; end: Date } {
  const start = new Date(`${isoDate}T00:00:00${IST_OFFSET}`);
  if (Number.isNaN(start.getTime())) throw new Error("Invalid date");
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export function istDateAt(isoDate: string, hhmm: string): Date {
  return new Date(`${isoDate}T${hhmm.slice(0, 5)}:00${IST_OFFSET}`);
}

/** 0 = Sunday … 6 = Saturday for an IST calendar date. */
export function istWeekday(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00${IST_OFFSET}`).getUTCDay();
}

/** The IST calendar date (YYYY-MM-DD) of an instant. */
export function toIstDate(instant: Date): string {
  return new Date(instant.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const timeFormatter = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const formatIstTime = (d: Date) => timeFormatter.format(d);
export const formatIstDate = (d: Date) => dateFormatter.format(d);
