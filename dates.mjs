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
export const eligible = (h, s) => {
  let r = schedule(h, s);
  return !!r && (r.mode !== "days" || r.days.includes(weekday(s)));
};
export function weekInfo(h, s) {
  const rule = schedule(h, s);
  const slots = range(monday(s), 7).filter(
    (x) => schedule(h, x) === rule && eligible(h, x),
  );
  const done = slots.filter((x) => h.log.includes(x)).length;
  const goal = rule?.mode === "flex" ? rule.count : slots.length;
  return { slots, done, goal };
}
export function due(h, s) {
  if (!eligible(h, s)) return false;
  if (schedule(h, s).mode !== "flex" || h.log.includes(s)) return true;
  const { done, goal } = weekInfo(h, s);
  return done < goal;
}
// Assign flexible targets to completed dates first, then to the last available
// dates. A week spanning two months contributes its quota only once.
export function stats(h, dates) {
  let done = 0,
    goal = 0;
  for (const s of dates) {
    if (!eligible(h, s)) continue;
    const checked = h.log.includes(s);
    if (schedule(h, s).mode !== "flex") {
      goal++;
      if (checked) done++;
      continue;
    }
    const w = weekInfo(h, s);
    const hits = w.slots.filter((x) => h.log.includes(x));
    const remaining = Math.max(0, w.goal - hits.length);
    const open = w.slots.filter((x) => !h.log.includes(x));
    if (hits.slice(0, w.goal).includes(s)) {
      done++;
      goal++;
    }
    if (remaining && open.slice(-remaining).includes(s)) goal++;
    // A late start never converts a smaller count into a completed week.
    if (s === w.slots.at(-1)) goal += Math.max(0, remaining - open.length);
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
  const weekly = schedule(h, end)?.mode === "flex";
  const active = h.rules.filter((r) => r.from <= end);
  const lastChange = active.findLastIndex(
    (r) => (r.mode === "flex") !== weekly,
  );
  const start = active[lastChange + 1]?.from;
  const unit = weekly ? "week" : "day";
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
  if (weekly) {
    for (let m = monday(first); m <= end; m = add(m, 7)) {
      const slots = range(m, 7).filter(
        (s) => s >= start && schedule(h, s)?.mode === "flex",
      );
      const hit = slots.filter((s) => logged.has(s)).length;
      const target = schedule(h, slots[0]).count;
      record(hit >= target, add(m, 6) < end);
    }
  } else {
    for (let s = first; s <= end; s = add(s, 1)) {
      if (eligible(h, s)) record(logged.has(s), s < end);
    }
  }
  return { current: h.end && h.end <= asOf ? 0 : current, best, unit };
}
