import assert from "node:assert/strict";
import test from "node:test";
import { longDate, parseContributions, yearStats, type Year } from "../lib/year.ts";

const day = (i: number) => new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10);
const graph = (counts: number[], skip = -1) => counts.map((count, i) => i === skip ? "" :
  `<td data-date="${day(i)}" id="c-${i}" class="d"></td><tool-tip for="c-${i}" class="sr">${count ? count.toLocaleString("en") : "No"} contribution${count === 1 ? "" : "s"} on some day.</tool-tip>`).reverse().join("\n");

test("reads the public graph in date order, including zero, one and thousands", () => {
  const counts = Array<number>(364).fill(0); counts[3] = 1; counts[10] = 1204;
  assert.deepEqual(parseContributions(graph(counts)), { start: "2026-01-04", counts });
});
test("refuses markup it does not understand instead of showing wrong numbers", () => {
  assert.throws(() => parseContributions("<html></html>"));
  assert.throws(() => parseContributions(graph(Array(364).fill(2), 40)), /gaps/);
  assert.throws(() => parseContributions(graph(Array(364).fill(2)).replaceAll("contributions", "contributi")));
});
test("derives totals, streak, best day, months and weekdays", () => {
  const counts = Array<number>(364).fill(0);
  counts[40] = 5; counts[41] = 2; counts[42] = 9; counts[60] = 1; // 2026-02-13, 14, 15 and 2026-03-05
  const year: Year = { start: "2026-01-04", counts, status: "live" }, stats = yearStats(year);
  assert.equal(stats.total, 17); assert.equal(stats.activeDays, 4);
  assert.deepEqual(stats.best, { day: 42, count: 9 }); assert.equal(longDate(year, 42), "15 February 2026");
  assert.deepEqual(stats.streak, { from: 40, to: 42, days: 3 });
  assert.deepEqual(stats.months.slice(0, 2), [{ key: "2026-02", count: 16 }, { key: "2026-03", count: 1 }]);
  assert.equal(stats.topMonth, 0); assert.equal(stats.topWeekday, 0); assert.equal(stats.weekdays[0], 9);
});
test("an empty year does not break", () => {
  const stats = yearStats({ start: "2026-01-04", counts: Array(364).fill(0), status: "live" });
  assert.equal(stats.total, 0); assert.deepEqual(stats.months, []); assert.equal(stats.streak.days, 0);
});
