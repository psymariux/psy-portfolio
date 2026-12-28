import assert from "node:assert/strict";
import test from "node:test";
import { calendar } from "../lib/calendar.ts";
import { yearStats, type Year } from "../lib/year.ts";
import snapshot from "../lib/contributions-snapshot.json" with { type: "json" };

const real: Year = { ...snapshot, status: "cached" };

test("the calendar holds every day once, in week columns", () => {
  const days = calendar(real).weeks.flat().filter(day => day !== null);
  assert.equal(days.length, real.counts.length);
  assert.equal(days.reduce((sum, day) => sum + day.count, 0), yearStats(real).total);
  assert.ok(days.every(day => (day.count === 0) === (day.level === 0) && day.level <= 4));
});

test("month labels never crowd each other", () => {
  const { months } = calendar(real);
  assert.ok(months.every((month, i) => !i || month.column - months[i - 1].column >= 3));
});
