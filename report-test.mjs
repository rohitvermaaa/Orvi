import test from "node:test";
import assert from "node:assert/strict";
import { history, recap } from "./report-data.mjs";

const workout = {
  name: "Gym",
  log: [
    "2025-12-31",
    "2026-01-01",
    "2026-01-01",
    "2026-01-02",
    "2026-01-03",
    "2026-01-04",
    "2026-01-09",
  ],
  rules: [{ from: "2025-12-31", mode: "times", count: 4 }],
  counts: { "2026-01-01": 3 },
  breaks: [{ from: "2026-01-02", to: "2026-01-02" }],
};
test("Reports count multiple sessions once each, filter breaks and future dates, include archived history", () => {
  const reading = {
    name: "Read",
    log: ["2026-01-01", "2026-01-06"],
    end: "2026-01-05",
    rules: [{ from: "2026-01-01", mode: "daily" }],
  };
  const record = history([workout, reading], "2026-01-08");
  assert.equal(record.all, 7);
  assert.equal(record.active.size, 4);
  assert.deepEqual(record.week, { key: "2025-12-29", n: 7 });
  assert.deepEqual(record.day, { key: "2026-01-01", n: 4 });
  const card = recap(record, 2026);
  assert.equal(card.total, 6);
  assert.equal(card.days, 3);
  assert.equal(card.longest, 2);
  assert.equal(card.best, "January");
  assert.equal(recap(record, 2025).days, 1);
  assert.equal(recap(record, 2024).best, null);
  assert(!JSON.stringify(card).includes("Gym"));
  assert(!JSON.stringify(card).includes("Read"));
});
test("Insights compare active dates and count check-ins independently", () => {
  const record = history(
    [
      {
        ...workout,
        log: ["2026-01-01", "2026-01-08", "2026-01-15", "2026-01-16"],
      },
    ],
    "2026-01-16",
  );
  assert.match(record.trends[0], /1 more/);
  assert.match(record.trends[1], /Thursday/);
  assert.match(record.trends[2], /6 check-ins/);
  assert.equal(history([], "2026-01-16").trends.length, 0);
});
