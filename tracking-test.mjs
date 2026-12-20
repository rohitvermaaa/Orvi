import { test } from "node:test";
import assert from "node:assert/strict";
import {
  range,
  eligible,
  quantity,
  changeCount,
  stats,
  weekInfo,
  streak,
  weekly,
  paused,
} from "./dates.mjs";
import { metrics, plan } from "./reminders.mjs";
import { changes, decode } from "./sync.mjs";

const week = range("2026-12-28", 7);
const [mon, tue, wed, thu, fri, sat, sun] = week;
const times = {
  id: "1",
  name: "Swim",
  rules: [{ mode: "times", count: 4, from: mon }],
  log: [],
};
const flex = { ...times, rules: [{ ...times.rules[0], mode: "flex" }] };
const daily = {
  ...times,
  id: "2",
  name: "Journal",
  rules: [{ mode: "daily", from: mon }],
};
const night = [{ time: "22:00" }];
const state = (h) => ({ demo: false, options: {}, habits: [h] });
test("old flexible day goals remain distinct even after duplicate taps", () => {
  assert(!weekly(undefined));
  assert(weekly(flex.rules[0]));
  assert(weekly(times.rules[0]));
  const one = changeCount(flex, mon, 1);
  assert.equal(changeCount(one, mon, 1), one);
  assert.deepEqual(changeCount(one, mon, -1), flex);
  assert.equal(weekInfo(one, mon).done, 1);
});
test("same-date sessions count separately but keep a single calendar entry", () => {
  let item = changeCount(times, tue, 4);
  assert.equal(weekInfo(item, tue).done, 4);
  assert.deepEqual(item.log, [tue]);
  assert.deepEqual(streak(item, sun), { current: 1, best: 1, unit: "week" });
  assert.equal(streak(item, mon).current, 0);
  assert.deepEqual(stats(changeCount(item, tue, 3), week), {
    done: 4,
    goal: 4,
  });
  item = changeCount(item, tue, -1);
  assert.equal(quantity(item, tue), 3);
  assert.deepEqual(stats(item, week), { done: 3, goal: 4 });
  assert.deepEqual(changeCount(item, tue, -3), times);
});
test("monthly and yearly credits never inflate beyond one weekly quota", () => {
  const item = changeCount(changeCount(times, thu, 3), fri, 5);
  assert.deepEqual(stats(item, week.slice(0, 4)), { done: 3, goal: 3 });
  assert.deepEqual(stats(item, week.slice(4)), { done: 1, goal: 1 });
  assert.equal(weekInfo(item, "2027-01-04").done, 0);
});
test("converting an existing goal to times preserves checks and prior targets", () => {
  const item = {
    ...flex,
    log: [mon, tue, wed, fri, "2027-01-04"],
    rules: [...flex.rules, { mode: "times", count: 6, from: "2027-01-04" }],
  };
  const updated = changeCount(item, "2027-01-04", 5);
  assert.deepEqual(stats(updated, week), { done: 4, goal: 4 });
  assert.deepEqual(streak(updated, "2027-01-04"), {
    current: 2,
    best: 2,
    unit: "week",
  });
});
test("Firestore round-trip handles both legacy booleans and per-date session counts", () => {
  const old = { ...times, log: [mon, tue] };
  const updated = changeCount(old, tue, 1);
  assert.deepEqual(changes(state(old), state(updated))[0].fields, {
    checks: { [tue]: 2 },
  });
  assert.deepEqual(changes(state(updated), state(old))[0].fields, {
    checks: { [tue]: true },
  });
  const saved = changes({ habits: [] }, state(updated));
  assert.deepEqual(saved[0].fields.checks, { [mon]: true, [tue]: 2 });
  assert.deepEqual(decode(saved), state(updated));
  assert.deepEqual(
    changes(state(updated), state(changeCount(updated, tue, -2)))[0].fields,
    { checks: { [tue]: false } },
  );
});
test("daily widget and nightly recap exclude weekly goals; weekly alarms stop at target", () => {
  const item = {
    ...changeCount(times, mon, 1),
    reminders: [{ time: "09:00" }],
  };
  const cards = metrics([item, flex, { ...daily, log: [mon] }], mon, new Map());
  assert.equal(cards[0].value, "100%");
  assert.equal(cards[0].note, "1 of 1 complete");
  assert.equal(cards[1].habit, undefined);
  assert.equal(cards[2].value, "2 check-ins");
  assert.deepEqual(
    plan([item, flex], night, mon).map((x) => x.body),
    ["Swim"],
  );
  assert.deepEqual(plan([changeCount(item, mon, 3), flex], night, mon, 7), []);
});
test("overlapping breaks adjust a week's quota once and preserve check-ins", () => {
  const item = {
    ...flex,
    log: [mon, tue, sun],
    breaks: [
      { from: tue, to: thu },
      { from: wed, to: fri },
    ],
  };
  assert(paused(item, tue) && paused(item, fri));
  assert(!eligible(item, wed));
  assert(eligible(item, sat));
  assert.deepEqual(weekInfo(item, mon), {
    done: 2,
    goal: 2,
    slots: [mon, sat, sun],
  });
  assert.deepEqual(stats(item, week), { done: 2, goal: 2 });
  assert.equal(changeCount(item, tue, -1), item);
  assert.deepEqual(stats({ ...item, breaks: [] }, week), { done: 3, goal: 4 });
});
test("full break weeks neither earn nor break a weekly streak", () => {
  const item = {
    ...times,
    log: [mon, "2027-01-11"],
    counts: { [mon]: 4, "2027-01-11": 4 },
    breaks: [{ from: "2027-01-04", to: "2027-01-10" }],
  };
  assert.equal(weekInfo(item, "2027-01-09").goal, 0);
  assert.equal(streak(item, "2027-01-11").current, 2);
});
test("quit goals require explicit checks, skip breaks and restart reminders on return", () => {
  const item = {
    ...daily,
    quit: true,
    breaks: [{ from: tue, to: fri }],
    log: [mon, sat],
  };
  assert.equal(streak(item, sun).current, 2);
  assert.equal(streak(item, "2027-01-04").current, 0);
  assert.deepEqual(stats(item, week), { done: 2, goal: 3 });
  assert.equal(plan([item], night, tue, 6).length, 1);
});
