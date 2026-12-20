export const key = (d) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join("-");
export const today = () => key(new Date());
export const date = (s) => new Date(s + "T12:00:00");
export const add = (s, n) => {
  let d = date(s);
  d.setDate(d.getDate() + n);
  return key(d);
};
export const fmt = (s, options) => date(s).toLocaleDateString("en-US", options);
export const weekday = (s) => (date(s).getDay() + 6) % 7;
export const monday = (s) => add(s, -weekday(s));
export const month = (s) => s.slice(0, 7) + "-01";
export const shift = (s, n) => {
  let d = date(month(s));
  d.setMonth(d.getMonth() + n);
  return key(d);
};
export const range = (s, n) => Array.from({ length: n }, (_, i) => add(s, i));
export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const schedule = (h, s) =>
  h.rules.findLast((r) => r.from <= s && (!h.end || s < h.end));
export const weekly = (r) => r?.mode === "flex" || r?.mode === "times";
export const paused = (h, s) =>
  !!h.breaks?.some(({ from, to }) => from <= s && s <= to);
export const eligible = (h, s) => {
  const r = schedule(h, s);
  return (
    !!r && !paused(h, s) && (r.mode !== "days" || r.days.includes(weekday(s)))
  );
};
// Every recorded date remains in log. Only additional sessions need extra storage.
// A pause or schedule change never destroys a previous check-in.
export function quantity(h, s) {
  if (!h.log.includes(s)) return 0;
  const n = h.counts?.[s];
  return Number.isSafeInteger(n) && n > 1 ? n : 1;
}
export function changeCount(h, s, delta) {
  if (!eligible(h, s) || !Number.isSafeInteger(delta)) return h;
  const current = quantity(h, s);
  const max = schedule(h, s).mode === "times" ? Number.MAX_SAFE_INTEGER : 1;
  const n = Math.min(max, Math.max(0, current + delta));
  if (n === current) return h;
  const next = {
    ...h,
    log: n ? (current ? h.log : [...h.log, s]) : h.log.filter((x) => x !== s),
  };
  if (n > 1 || h.counts?.[s]) {
    next.counts = { ...h.counts };
    if (n > 1) next.counts[s] = n;
    else delete next.counts[s];
    if (!Object.keys(next.counts).length) delete next.counts;
  }
  return next;
}
const credit = (h, s, r) =>
  r.mode === "times" ? quantity(h, s) : Number(h.log.includes(s));
export function weekInfo(h, s) {
  const rule = schedule(h, s);
  if (!rule) return { slots: [], done: 0, goal: 0 };
  const scheduled = range(monday(s), 7).filter((x) => schedule(h, x) === rule);
  const slots = scheduled.filter((x) => eligible(h, x));
  const done = slots.reduce((n, x) => n + credit(h, x, rule), 0);
  // Only explicitly paused dates reduce a quota. A partial starting week
  // still has the chosen target unless it also contains a break.
  const goal = weekly(rule)
    ? Math.ceil((rule.count * slots.length) / scheduled.length)
    : slots.length;
  return { slots, done, goal };
}
export function due(h, s) {
  if (!eligible(h, s)) return false;
  if (!weekly(schedule(h, s)) || h.log.includes(s)) return true;
  const { done, goal } = weekInfo(h, s);
  return done < goal;
}
// Assign flexible credit in chronological order; the remaining target is
// assigned to the last eligible slots, even across a month/year boundary.
export function stats(h, dates) {
  let done = 0,
    goal = 0;
  const selected = new Set(dates);
  const seen = new Set();
  for (const s of selected) {
    if (!eligible(h, s)) continue;
    const rule = schedule(h, s);
    if (!weekly(rule)) {
      goal++;
      if (h.log.includes(s)) done++;
      continue;
    }
    const id = monday(s) + ":" + rule.from;
    if (seen.has(id)) continue;
    seen.add(id);
    const week = weekInfo(h, s);
    let remaining = week.goal;
    const open = [];
    for (const x of week.slots) {
      const n = Math.min(remaining, credit(h, x, rule));
      if (!n) open.push(x);
      remaining -= n;
      if (selected.has(x)) {
        done += n;
        goal += n;
      }
    }
    if (remaining) {
      for (const x of open.slice(-remaining)) if (selected.has(x)) goal++;
      if (selected.has(week.slots.at(-1)))
        goal += Math.max(0, remaining - open.length);
    }
  }
  return { done, goal };
}
export function sample(now) {
  const start = add(monday(now), -35);
  return [
    ["Morning workout", 0, 0],
    ["Read 20 pages", 1, 1],
    ["Drink water", 2, 2],
    ["Meditate", 3, 3],
    ["Evening skincare", 4, 4],
  ].map(([name, icon, color], i) => {
    const h = {
      name,
      icon,
      color,
      id: String(i),
      rules: [
        {
          from: start,
          mode: i === 0 ? "flex" : "daily",
          count: 3,
          days: [0, 2, 4],
        },
      ],
      log: [],
    };
    for (const s of range(start, 43)) {
      if (s > now) break;
      if (
        i === 0
          ? s === now ||
            ((s < monday(now) || weekday(s) < 4) &&
              [0, 3, 6].includes(weekday(s)))
          : s === now
            ? i === 1
            : (date(s).getDate() * 7 + i * 3) % 11 > 2
      )
        h.log.push(s);
    }
    return h;
  });
}
// A day remains open until midnight. Flexible weeks remain open through Sunday.
// Compare streaks in the same unit, starting at the last switch between days and weeks.
export function streak(h, asOf) {
  const end = h.end && h.end <= asOf ? add(h.end, -1) : asOf;
  const byWeek = weekly(schedule(h, end));
  const active = h.rules.filter((r) => r.from <= end);
  const lastChange = active.findLastIndex((r) => weekly(r) !== byWeek);
  const start = active[lastChange + 1]?.from;
  const unit = byWeek ? "week" : "day";
  let best = 0,
    current = 0;
  if (!start) return { current, best, unit };
  const logged = new Set(h.log.filter((s) => s >= start && s <= end));
  if (!logged.size) return { current, best, unit };
  function record(hit, closed) {
    if (hit) {
      current++;
      best = Math.max(best, current);
    } else if (closed) current = 0;
  }
  const first = [...logged].sort()[0];
  if (byWeek) {
    for (let m = monday(first); m <= end; m = add(m, 7)) {
      const anchor = m < start ? start : m;
      const { slots, goal } = weekInfo(h, anchor);
      if (!goal) continue;
      const hit = slots.reduce(
        (n, x) => n + (x <= end ? credit(h, x, schedule(h, x)) : 0),
        0,
      );
      record(hit >= goal, add(m, 6) < end);
    }
  } else {
    for (let s = first; s <= end; s = add(s, 1)) {
      if (eligible(h, s)) record(logged.has(s), s < end);
    }
  }
  return { current: h.end && h.end <= asOf ? 0 : current, best, unit };
}
