/** The last year of GitHub contributions, one count per day, oldest first. */
export type Year = { start: string; counts: number[]; status: "live" | "cached" };
export type Span = { from: number; to: number };
export type YearStats = {
  total: number;
  activeDays: number;
  best: { day: number; count: number };
  streak: Span & { days: number };
  /** Index 0 is the calendar month holding the first active day. */
  months: { key: string; count: number }[];
  topMonth: number;
  /** Sunday first, like the GitHub graph. */
  weekdays: number[];
  topWeekday: number;
};

const DAY = 86_400_000;
export const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function dateOf(year: Year, day: number) { return new Date(Date.parse(`${year.start}T00:00:00Z`) + day * DAY); }
export function weekdayOf(year: Year, day: number) { return dateOf(year, day).getUTCDay(); }
export function longDate(year: Year, day: number) {
  const date = dateOf(year, day);
  return `${date.getUTCDate()} ${monthNames[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Reads GitHub's public contribution graph. Throws when the markup no longer matches. */
export function parseContributions(html: string): { start: string; counts: number[] } {
  const dates = new Map<string, string>();
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date=[^>]*>/g)) {
    const date = /\bdata-date="(\d{4}-\d{2}-\d{2})"/.exec(cell)?.[1], id = /\bid="([^"]+)"/.exec(cell)?.[1];
    if (date && id) dates.set(id, date);
  }
  const days: [string, number][] = [];
  for (const [, id, label] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) {
    const date = dates.get(id);
    const count = /^\s*(?:(No)|([\d,]+)) contributions?\b/.exec(label);
    if (date && count) days.push([date, count[1] ? 0 : Number(count[2].replaceAll(",", ""))]);
  }
  days.sort((a, b) => a[0].localeCompare(b[0]));
  if (days.length < 300 || days.length !== dates.size) throw new Error(`Unexpected contribution graph: ${days.length} of ${dates.size} days`);
  const start = days[0][0];
  if (days.some(([date], i) => Date.parse(date) !== Date.parse(start) + i * DAY)) throw new Error("The contribution graph has gaps");
  return { start, counts: days.map(([, count]) => count) };
}

export function yearStats(year: Year): YearStats {
  const { counts } = year;
  let total = 0, activeDays = 0, best = 0, run = 0;
  const streak = { from: 0, to: 0, days: 0 }, weekdays = Array<number>(7).fill(0), byMonth = new Map<string, number>();
  counts.forEach((count, day) => {
    total += count;
    if (count > counts[best]) best = day;
    weekdays[weekdayOf(year, day)] += count;
    if (total) { const key = dateOf(year, day).toISOString().slice(0, 7); byMonth.set(key, (byMonth.get(key) ?? 0) + count); }
    if (!count) { run = 0; return; }
    activeDays++; run++;
    if (run > streak.days) Object.assign(streak, { from: day - run + 1, to: day, days: run });
  });
  const months = [...byMonth].map(([key, count]) => ({ key, count }));
  return {
    total, activeDays, best: { day: best, count: counts[best] ?? 0 }, streak, months, weekdays,
    topMonth: months.reduce((top, month, i) => month.count > months[top].count ? i : top, 0),
    topWeekday: weekdays.reduce((top, count, i) => count > weekdays[top] ? i : top, 0),
  };
}
