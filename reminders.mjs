import {
  add,
  due,
  range,
  key,
  weekday,
  weekly,
  schedule,
  eligible,
  quantity,
  weekInfo,
  paused,
} from "./dates.mjs";
export function outstanding(habits, day) {
  return habits.filter(
    (h) => !weekly(schedule(h, day)) && !h.log.includes(day) && due(h, day),
  );
}
export function at(day, alarm) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(alarm?.time)) return NaN;
  const d = new Date(day + "T" + alarm.time + ":00");
  d.setMinutes(d.getMinutes() + Number(alarm.offset || 0));
  return d.getTime();
}
export function plan(habits, daily, start, days = 1) {
  const events = new Map();
  function insert(day, alarm, habit) {
    const ms = at(day, alarm);
    if (
      !Number.isFinite(ms) ||
      (habit && paused(habit, key(new Date(ms)))) ||
      key(new Date(ms)) < start ||
      key(new Date(ms)) >= add(start, days)
    )
      return;
    const item = events.get(ms) || { ms, names: new Set(), daily: false };
    if (habit) item.names.add(habit.name);
    else item.daily = true;
    events.set(ms, item);
  }
  for (const day of range(add(start, -1), days + 2)) {
    const todo = outstanding(habits, day);
    for (const h of habits) {
      if (!h.reminders?.length || !eligible(h, day)) continue;
      const r = schedule(h, day);
      if (r.mode === "times") {
        const { done, goal } = weekInfo(h, day);
        if (done >= goal) continue;
      } else if (h.log.includes(day) || !due(h, day)) continue;
      for (const alarm of h.reminders) insert(day, alarm, h);
    }
    if (!todo.length) continue;
    for (const alarm of daily || [])
      if (!alarm.days || alarm.days.includes(weekday(day))) insert(day, alarm);
  }
  return [...events.values()]
    .sort((a, b) => a.ms - b.ms)
    .map(({ ms, names, daily }) => {
      const pending = outstanding(habits, key(new Date(ms)));
      const body = daily
        ? pending.length +
          " habit" +
          (pending.length === 1 ? "" : "s") +
          " left today · " +
          pending.map((h) => h.name).join(", ")
        : [...names].join(" · ");
      return { ms, body: body.slice(0, 160) };
    });
}
export function metrics(habits, day, runs) {
  const dueToday = habits.filter(
    (h) => !weekly(schedule(h, day)) && eligible(h, day),
  );
  const left = outstanding(habits, day);
  const best = habits
    .filter((h) => !h.end || h.end > day)
    .map((h) => ({ name: h.name, ...runs.get(h.id) }))
    .sort((a, b) => b.current - a.current)[0];
  const counts = range(add(day, -6), 7).map((s) =>
    habits.reduce((n, h) => n + (eligible(h, s) ? quantity(h, s) : 0), 0),
  );
  return [
    {
      title: "Daily progress",
      value:
        (dueToday.length
          ? Math.round(100 * (1 - left.length / dueToday.length))
          : 0) + "%",
      note:
        dueToday.length - left.length + " of " + dueToday.length + " complete",
    },
    {
      title: "Up next",
      value: left[0]?.name || "All clear",
      note: left.length ? left.length + " remaining" : "Nothing pending",
      habit: left[0],
    },
    {
      title: "Last 7 days",
      value: counts.reduce((a, b) => a + b, 0) + " check-ins",
      note: counts.filter(Boolean).length + " active days",
      counts,
    },
    {
      title: "Top streak",
      value: best?.current
        ? best.current + " " + best.unit + (best.current === 1 ? "" : "s")
        : "Start today",
      note: best?.current ? best.name : "Check off a habit",
    },
  ];
}
