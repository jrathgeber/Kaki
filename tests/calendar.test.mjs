import assert from "node:assert/strict";
import test from "node:test";
import { dayKey, daysWithWriting, monthGrid, writingsOnDay } from "../js/calendar.js";

test("a local day keeps its calendar date", () => {
  const afternoon = new Date(2026, 11, 27, 15, 30).getTime();
  assert.equal(dayKey(afternoon), "2026-12-27");
});

test("the month is six Sunday-first weeks", () => {
  const cells = monthGrid(2026, 11);
  assert.equal(cells.length, 42);
  assert.equal(cells.filter((cell) => cell.inMonth).length, 31);
  const the27th = cells.find((cell) => cell.inMonth && cell.day === 27);
  assert.equal(the27th.key, "2026-12-27");
  assert.equal(new Date(2026, 11, 27).getDay(), cells.indexOf(the27th) % 7);
});

test("a date shows the writing saved that day", () => {
  const today = new Date(2026, 11, 27, 9).getTime();
  const yesterday = new Date(2026, 11, 26, 21).getTime();
  const drafts = [
    { id: "now", text: "こんにちは", updatedAt: today, createdAt: yesterday },
    { id: "old", text: "ありがとう", updatedAt: yesterday, createdAt: yesterday },
  ];
  const history = [
    { id: "check", text: "こんにちは", createdAt: today },
  ];
  const days = daysWithWriting(drafts, history);
  assert.equal(days.has("2026-12-27"), true);
  assert.equal(days.has("2026-12-26"), true);
  const items = writingsOnDay(drafts, history, "2026-12-27");
  assert.deepEqual(items.map((item) => item.type === "draft" ? item.draft.id : item.entry.id), ["now", "check"]);
  assert.equal(writingsOnDay(drafts, history, "2026-12-26")[0].draft.id, "old");
});
