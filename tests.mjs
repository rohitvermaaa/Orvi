import test from "node:test";
import assert from "node:assert/strict";
import { streak, stats, due, month, shift, range, monday } from "./dates.mjs";
const h = {
  rules: [{ from: "2026-12-01", mode: "flex", count: 3 }],
  log: ["2026-12-29", "2027-01-01", "2027-01-03"],
};
test("one quota across the new year", () => {
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
  assert.equal(month("2027-01-15"), "2027-01-01");
  const week = range(monday("2027-01-03"), 7);
  assert.deepEqual(stats(h, week.slice(0, 4)), { goal: 1, done: 1 });
  assert.deepEqual(stats(h, week.slice(4)), { goal: 2, done: 2 });
  assert(!due(h, "2027-01-02"));
  assert(due(h, "2027-01-01"));
});
test("partial week and selected weekdays", () => {
  const week = range("2026-12-14", 7);
  assert.equal(
    stats({ ...h, rules: [{ ...h.rules[0], from: week[5] }] }, week).goal,
    3,
  );
  assert.equal(
    stats(
      {
        ...h,
        rules: [{ from: week[0], mode: "days", days: [0, 2, 4] }],
        end: week[3],
      },
      week,
    ).goal,
    2,
  );
});
test("a weekly streak survives an unfinished week, then expires", () => {
  assert.deepEqual(streak(h, "2027-01-10"), {
    current: 1,
    best: 1,
    unit: "week",
  });
  assert.equal(streak(h, "2027-01-11").current, 0);
});
test("selected days skip weekends and allow corrections", () => {
  const a = {
    rules: [{ from: "2026-12-14", mode: "days", days: [0, 2, 4] }],
    log: ["2026-12-16", "2026-12-18"],
  };
  assert.equal(streak(a, "2026-12-21").current, 2);
  assert.deepEqual(streak(a, "2026-12-22"), {
    current: 0,
    best: 2,
    unit: "day",
  });
  a.log.push("2026-12-21");
  assert.equal(streak(a, "2026-12-22").current, 3);
});
import { changes, decode, importGuest } from "./sync.mjs";
test("separate dates and settings do not overwrite other devices", () => {
  const a = { ...h, id: "123", name: "Read" };
  const before = { habits: [a], options: { theme: "Dark" } };
  const ops = changes(before, {
    ...before,
    habits: [{ ...a, log: [...a.log.slice(1), "2027-01-04"] }],
  });
  assert.deepEqual(ops[0].fields, {
    checks: { "2026-12-29": false, "2027-01-04": true },
  });
  const fresh = { habits: [], options: {} };
  const first = importGuest(fresh, before);
  assert.deepEqual(importGuest(first, before), first);
  assert.deepEqual(decode(changes(fresh, first)), { ...before, demo: false });
  assert.deepEqual(changes(before, { ...before, habits: [] }), [
    { id: "123", remove: true },
  ]);
});
import { plan, at } from "./reminders.mjs";
const gym = {
  id: "12",
  name: "Gym",
  rules: [{ from: "2026-12-14", mode: "days", days: [0, 2] }],
  log: [],
  reminders: [
    { time: "10:00", offset: -30 },
    { time: "10:00", offset: 30 },
  ],
};
const mondayDate = "2026-12-14";
const night = [{ time: "22:00" }];
test("before and after reminders, only due days; end-of-day stops when complete", () => {
  const list = plan([gym], night, mondayDate, 2);
  assert.deepEqual(
    list.map((e) => e.ms),
    ["09:30", "10:30", "22:00"].map((time) => at(mondayDate, { time })),
  );
  assert.deepEqual(
    plan([{ ...gym, log: [mondayDate] }], night, mondayDate, 2),
    [],
  );
  assert.equal(
    plan([gym], [{ time: "22:00", days: [2] }], mondayDate).length,
    2,
  );
});
test("offset crosses midnight and duplicate times coalesce", () => {
  const alarm = { time: "00:15", offset: -30 };
  const events = plan(
    [{ ...gym, reminders: [alarm, alarm] }],
    [],
    "2026-12-13",
  );
  assert.deepEqual(events, [
    { body: "Gym", ms: at("2026-12-13", { time: "23:45" }) },
  ]);
});
test("flexible goal reached suppresses all reminders for rest of week", () => {
  assert.deepEqual(
    plan(
      [
        {
          ...h,
          name: "Run",
          rules: [{ from: mondayDate, mode: "flex", count: 1 }],
          log: [mondayDate],
          reminders: gym.reminders,
        },
      ],
      night,
      mondayDate,
      7,
    ),
    [],
  );
});
import { weekInfo } from "./dates.mjs";
const four = {
  ...h,
  rules: [{ from: "2026-12-14", mode: "flex", count: 4 }],
  log: [],
};
const dates = range("2026-12-14", 7);
test("all four-day combinations meet the goal and extras never inflate progress", () => {
  for (let mask = 0; mask < 128; mask++) {
    const log = dates.filter((s, i) => mask & (1 << i));
    const habit = { ...four, log };
    assert.deepEqual(stats(habit, dates), {
      done: Math.min(4, log.length),
      goal: 4,
    });
    assert.equal(streak(habit, dates[6]).current, Number(log.length >= 4));
    assert.equal(weekInfo(habit, dates[5]).done, log.length);
    if (log.length >= 4)
      assert.deepEqual(plan([habit], night, dates[0], 7), []);
    assert.equal(weekInfo(habit, "2026-12-21").done, 0);
  }
});
test("late start, same date, and month boundary never lower or double a target", () => {
  const late = {
    ...four,
    rules: [{ ...four.rules[0], from: dates[5] }],
    log: [dates[5], dates[5], dates[6]],
  };
  assert.deepEqual(stats(late, dates), { done: 2, goal: 4 });
  assert.equal(streak(late, dates[6]).current, 0);
  const next = range("2026-12-28", 7);
  const cross = { ...four, log: next.slice(1, 6) };
  assert.deepEqual(stats(cross, next.slice(0, 4)), { done: 3, goal: 3 });
  assert.deepEqual(stats(cross, next.slice(4)), { done: 1, goal: 1 });
});
