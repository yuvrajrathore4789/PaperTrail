// Dates are plain "YYYY-MM-DD" strings, handled in UTC, so no timezone can shift a day.
// Strings in this format also compare correctly with < and >.

const DAY_MS = 86_400_000;

const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
const nextDay = (date: string) => new Date(toMs(date) + DAY_MS).toISOString().slice(0, 10);

export function isWorkingDay(date: string): boolean {
  const day = new Date(toMs(date)).getUTCDay();
  return day !== 0 && day !== 6; // public holidays are ignored, as the brief says
}

/** The n-th working day after `date`. `date` itself never counts. */
export function addWorkingDays(date: string, n: number): string {
  let current = date;
  let counted = 0;
  while (counted < n) {
    current = nextDay(current);
    if (isWorkingDay(current)) counted++;
  }
  return current;
}

/** Working days from `from` to `to`: positive if `to` is later, negative if earlier. */
export function workingDaysBetween(from: string, to: string): number {
  if (to < from) return -workingDaysBetween(to, from);
  let count = 0;
  for (let d = from; d < to; ) {
    d = nextDay(d);
    if (isWorkingDay(d)) count++;
  }
  return count;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toMs(date));
}