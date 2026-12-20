import React, { useState, useLayoutEffect } from "react";
import {
  Flame,
  ChevronLeft,
  ChevronRight,
  Check,
  Sun,
  Moon,
  Monitor,
  ArrowUpRight,
} from "lucide-react";
import {
  eligible,
  quantity,
  fmt,
  range,
  weekday,
  add,
  shift,
} from "./dates.mjs";
import "./features.css";
export const ink = (h) => h.tint || palette[h.color];
export const palette = [
  "#e46839",
  "#19876f",
  "#3d84ce",
  "#8963c6",
  "#d75c85",
  "#b57e0e",
  "#577b36",
  "#5964cc",
];
const accents = [
  ["Apricot", "#e75b34", "#ff936d"],
  ["Pine", "#187861", "#65d5af"],
  ["Iris", "#7156be", "#b6a0ff"],
  ["Ocean", "#236eba", "#7bb8ff"],
  ["Rose", "#bf466d", "#ff91b2"],
];
export function useAppearance(options, modal) {
  useLayoutEffect(() => {
    if (modal === "appearance") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function apply() {
      const dark =
        options.theme === "Dark" ||
        ((!options.theme || options.theme === "System") && media.matches);
      const body = document.body;
      body.classList.toggle("night", dark);
      body.classList.toggle("compact", !!options.compact);
      const accent = accents[options.accent || 0];
      body.style.setProperty("--accent", accent[1]);
      body.style.setProperty("--highlight", dark ? accent[2] : accent[1]);
      document.querySelector("meta[name=theme-color]").content = dark
        ? "#14181d"
        : "#faf9f6";
    }
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [options.theme, options.accent, options.compact, modal]);
}
export function Appearance({ options, save }) {
  const [prefs, set] = useState(options);
  useAppearance(prefs);
  const update = (patch) => set({ ...prefs, ...patch });
  return (
    <div className="settings">
      <h2>Appearance</h2>
      <b>Theme</b>
      <div className="segment">
        {[Sun, Moon, Monitor].map((Icon, i) => {
          const theme = ["Light", "Dark", "System"][i];
          return (
            <button
              key={theme}
              aria-pressed={(prefs.theme || "System") === theme}
              onClick={() => update({ theme })}
            >
              <Icon />
              {theme}
            </button>
          );
        })}
      </div>
      <b>Accent color</b>
      <div className="colors">
        {accents.map(([name, color], i) => (
          <button
            aria-label={name}
            key={name}
            style={{ background: color }}
            onClick={() => update({ accent: i })}
            aria-pressed={(prefs.accent || 0) === i}
          >
            {(prefs.accent || 0) === i && <Check />}
          </button>
        ))}
      </div>
      {[
        ["compact", "Compact habit list"],
        ["hideStreaks", "Hide streaks on Today"],
        ["quietFinish", "Turn off celebrations"],
      ].map(([key, text]) => (
        <button
          key={key}
          className="spread switch"
          role="switch"
          aria-checked={!!prefs[key]}
          onClick={() => update({ [key]: !prefs[key] })}
        >
          {text}
          <i />
        </button>
      ))}
      <button className="primary wide" onClick={() => save(prefs)}>
        Save preferences
      </button>
    </div>
  );
}
export function Run({ value, detail = false }) {
  const { current, best, unit } = value;
  if (!detail)
    return current ? (
      <span className="run" title={current + " " + unit + " streak"}>
        <Flame />
        {current}
        {unit === "week" ? "w" : ""}
      </span>
    ) : null;
  const length = (n) => n + " " + unit + (n === 1 ? "" : "s");
  return (
    <small className="runDetail">
      <Flame />
      Current {length(current)} <span>·</span> Best {length(best)}
    </small>
  );
}
export function Heatmap({ habits, now, visit }) {
  const [zoom, enlarge] = useState(null);
  const [year, setYear] = useState(+now.slice(0, 4)),
    [id, select] = useState(""),
    [focus, inspect] = useState(now);
  const chosen = habits.find((h) => h.id === id);
  const counts = new Map();
  for (const h of chosen ? [chosen] : habits)
    for (const day of h.log)
      if (day.startsWith(String(year)) && eligible(h, day))
        counts.set(day, (counts.get(day) || 0) + quantity(h, day));
  const max = Math.max(1, ...counts.values());
  const count = (s) => counts.get(s) || 0;
  const label = (s) =>
    fmt(s, { month: "short", day: "numeric", year: "numeric" }) +
    " · " +
    count(s) +
    " check-in" +
    (count(s) === 1 ? "" : "s");
  function move(delta) {
    setYear(year + delta);
    inspect(year + delta + "-01-01");
  }
  return (
    <section
      className="panel heat"
      style={{ "--heat": chosen ? ink(chosen) : "var(--highlight)" }}
    >
      <div className="spread">
        <h3>Activity</h3>
        <div className="arrows">
          <button aria-label="Previous year" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <strong>{year}</strong>
          <button
            aria-label="Next year"
            disabled={year >= +now.slice(0, 4)}
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="spread filter">
        <select
          aria-label="Filter activity"
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All habits</option>
          {habits.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
        <small>
          {counts.size} active {counts.size === 1 ? "day" : "days"}
        </small>
      </div>
      <div className={zoom === null ? "atlas" : "atlas zoomed"}>
        {Array.from({ length: 12 }, (_, i) => {
          if (zoom !== null && i !== zoom) return null;
          const start = shift(year + "-01-01", i);
          return (
            <div key={start}>
              <button
                className="monthZoom"
                aria-expanded={zoom === i}
                onClick={() => enlarge(zoom === null ? i : null)}
              >
                {fmt(start, { month: zoom === null ? "short" : "long" })}{" "}
                {zoom !== null && <span>Show year</span>}
              </button>
              {zoom !== null && (
                <div className="tiles">
                  {["M", "T", "W", "T", "F", "S", "S"].map((d, index) => (
                    <small key={index}>{d}</small>
                  ))}
                </div>
              )}
              <div className="tiles">
                {range(start, +add(shift(start, 1), -1).slice(-2)).map((s) => (
                  <button
                    key={s}
                    disabled={s > now}
                    title={label(s)}
                    aria-label={label(s)}
                    aria-pressed={s === focus}
                    onClick={() => {
                      inspect(s);
                      if (zoom === null && window.innerWidth < 781) enlarge(i);
                    }}
                    style={{
                      gridColumn: weekday(s) + 1,
                      "--level": count(s)
                        ? 35 + (65 * count(s)) / max + "%"
                        : "0%",
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="spread heatFoot">
        <button onClick={() => visit(focus)}>
          {label(focus)}
          <ArrowUpRight />
        </button>
        <small>
          Less{" "}
          {[0, 45, 70, 100].map((n) => (
            <i key={n} style={{ "--level": n + "%" }} />
          ))}{" "}
          More
        </small>
      </div>
    </section>
  );
}
