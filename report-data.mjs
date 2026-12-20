import { add, eligible, fmt, quantity, weekday, monday } from "./dates.mjs";

export const countLabel = (n, word) =>
  n.toLocaleString("en-US") + " " + word + (n === 1 ? "" : "s");
function peak(counts) {
  let best;
  for (const [key, n] of counts) if (!best || n > best.n) best = { key, n };
  return best;
}
const inc = (m, k, n) => m.set(k, (m.get(k) || 0) + n);
export function history(habits, now) {
  const totals = new Map(),
    byHabit = new Map(),
    weeks = new Map(),
    months = new Map();
  let all = 0;
  for (const h of habits) {
    for (const day of new Set(h.log)) {
      if (day > now || !eligible(h, day)) continue;
      const n = quantity(h, day);
      if (n <= 0) continue;
      inc(totals, day, n);
      inc(byHabit, h, n);
      inc(weeks, monday(day), n);
      inc(months, day.slice(0, 7), n);
      all += n;
    }
  }
  const sorted = [...totals.keys()].sort();
  const active = new Set(sorted);
  const weekStart = add(now, -6),
    previous = add(now, -13);
  let recent = 0,
    prior = 0;
  const weekdays = Array(7).fill(0);
  for (const day of sorted) {
    if (day >= weekStart) recent++;
    else if (day >= previous) prior++;
    weekdays[weekday(day)]++;
  }
  const strongest = Math.max(...weekdays);
  const trends = [];
  if (sorted[0] <= previous) {
    const delta = recent - prior;
    trends.push(
      "You checked in on " +
        countLabel(recent, "day") +
        " in the last seven days, " +
        (delta === 0
          ? "matching the previous seven."
          : Math.abs(delta) +
            (delta > 0 ? " more" : " fewer") +
            " than the previous seven."),
    );
  }
  if (strongest >= 3 && weekdays.filter((n) => n === strongest).length === 1) {
    const label = fmt(add("2024-01-01", weekdays.indexOf(strongest)), {
      weekday: "long",
    });
    trends.push(
      label +
        " is your most active weekday. You’ve checked in on " +
        strongest +
        " " +
        label +
        "s.",
    );
  }
  const top = peak(byHabit);
  if (top)
    trends.push(
      "Your most logged habit is " +
        top.key.name +
        " with " +
        countLabel(top.n, "check-in") +
        ".",
    );
  return {
    all,
    active,
    totals,
    week: peak(weeks),
    month: peak(months),
    day: peak(totals),
    sorted,
    trends,
    top,
  };
}

export function recap(record, year) {
  const months = Array(12).fill(0);
  let total = 0,
    days = 0,
    longest = 0,
    run = 0,
    last;
  for (const day of record.sorted) {
    if (Number(day.slice(0, 4)) !== year) continue;
    const n = record.totals.get(day);
    months[Number(day.slice(5, 7)) - 1] += n;
    total += n;
    days++;
    run = last && add(last, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  const best = months.indexOf(Math.max(...months));
  return {
    year,
    total,
    days,
    longest,
    months,
    best: total
      ? fmt(year + "-" + String(best + 1).padStart(2, "0") + "-01", {
          month: "long",
        })
      : null,
  };
}
