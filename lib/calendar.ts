import { dateOf, longDate, monthNames, weekdayOf, type Year } from "./year.ts";

export type Day = { day: number; count: number; level: number; title: string };

/** The year as the GitHub graph lays it out: one column per week, Sunday on top. */
export function calendar(year: Year) {
  const offset = weekdayOf(year, 0);
  const sorted = year.counts.filter(Boolean).sort((a, b) => a - b);
  // Quartiles of the active days, so one very busy day does not flatten the rest.
  const steps = [0.25, 0.5, 0.75].map(q => sorted[Math.floor(q * (sorted.length - 1))] ?? 0);
  const level = (count: number) => count ? 1 + steps.filter(step => count > step).length : 0;
  const cells: (Day | null)[] = [
    ...Array<null>(offset).fill(null),
    ...year.counts.map((count, day) => ({ day, count, level: level(count), title: `${count || "No"} contribution${count === 1 ? "" : "s"} on ${longDate(year, day)}` })),
  ];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const months: { column: number; label: string }[] = [];
  let previous = -1;
  weeks.forEach((week, column) => {
    const first = week.find(Boolean);
    if (!first) return;
    const month = dateOf(year, first.day).getUTCMonth();
    if (month === previous) return;
    previous = month;
    // A month that only shows its tail would print on top of the next label.
    if (months.length && column - months[months.length - 1].column < 3) months.pop();
    months.push({ column, label: monthNames[month].slice(0, 3) });
  });
  return { weeks, months: months.filter(m => m.column <= weeks.length - 2) };
}

/** The empty weeks before the first contribution say nothing; the month names keep the dates honest. */
export function activeWeeks(year: Year, least = 26) {
  const { weeks, months } = calendar(year);
  const first = Math.max(0, Math.min(weeks.findIndex(week => week.some(day => day?.count)), weeks.length - least));
  return { weeks: weeks.slice(first), months: months.filter(m => m.column >= first).map(m => ({ ...m, column: m.column - first })) };
}
