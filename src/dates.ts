/** Dates are plain "YYYY-MM-DD" text, handled in UTC so that clock changes cannot move them. */
export type Day = string;
const MS = 86_400_000;
const time = (day: Day) => Date.parse(day + 'T00:00:00Z');
const text = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

export function isDay(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(time(day)) && text(time(day)) === day;
}
export function addDays(day: Day, days: number): Day { return text(time(day) + days * MS); }
export function daysBetween(from: Day, to: Day): number { return (time(to) - time(from)) / MS; }

/** The same date so many months later, or the last day of that month if it is too short. */
export function addMonths(day: Day, months: number): Day {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return text(Date.UTC(year, month - 1 + months, Math.min(date, last)));
}
