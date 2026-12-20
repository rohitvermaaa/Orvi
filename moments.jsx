import React, { useState, useEffect } from "react";
import { Palmtree, ChevronDown, Check } from "lucide-react";
import { add, fmt, paused } from "./dates.mjs";
import "./moments.css";

const dayLabel = (s) =>
  fmt(s, { day: "numeric", month: "short", year: "numeric" });
export function Breaks({ habits, now, save }) {
  const [from, start] = useState(now),
    [to, end] = useState(add(now, 2)),
    [reason, choose] = useState("Vacation"),
    [selected, select] = useState(null);
  const active = habits.filter((h) => !h.end || h.end > now);
  const picks = active.filter((h) => !selected || selected.includes(h.id));
  const periods = new Map();
  for (const h of habits)
    for (const b of h.breaks || []) {
      if (b.to < now) continue;
      const id = JSON.stringify([b.from, b.to, b.reason]);
      if (!periods.has(id)) periods.set(id, { b, items: [] });
      periods.get(id).items.push(h);
    }
  if (!active.length && !periods.size) return null;
  const conflict = picks.find((h) =>
    h.breaks?.some((b) => from <= b.to && to >= b.from),
  );
  const invalid =
    !picks.length || !from || !to || from < now || to < from || !!conflict;
  function resume({ b, items }) {
    save(
      habits.map((h) =>
        !items.includes(h)
          ? h
          : {
              ...h,
              breaks: h.breaks.flatMap((r) => {
                if (r.from !== b.from || r.to !== b.to || r.reason !== b.reason)
                  return [r];
                return r.from < now ? [{ ...r, to: add(now, -1) }] : [];
              }),
            },
      ),
    );
  }
  return (
    <section className="breaks">
      {[...periods].map(([key, group]) => {
        const { b, items } = group;
        return (
          <div key={key} className="breakRow">
            <div>
              <strong>{b.reason || "Break"}</strong>
              <small>
                {dayLabel(b.from)} – {dayLabel(b.to)}
              </small>
              <small>{items.map((h) => h.name).join(", ")}</small>
            </div>
            <button type="button" onClick={() => resume(group)}>
              {b.from > now ? "Cancel break" : "Resume now"}
            </button>
          </div>
        );
      })}
      {!!active.length && (
        <details>
          <summary>
            <Palmtree />
            Take a Break
            <ChevronDown />
          </summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!invalid)
                save(
                  habits.map((h) =>
                    picks.includes(h)
                      ? {
                          ...h,
                          breaks: [...(h.breaks || []), { from, to, reason }],
                        }
                      : h,
                  ),
                );
            }}
          >
            <small>
              Pause reminders and protect streaks. Weekly targets adjust to the
              days available. Check-ins on paused dates stay saved but don’t
              count during the break.
            </small>
            <label>
              Reason
              <select value={reason} onChange={(e) => choose(e.target.value)}>
                {["Vacation", "Rest", "Sick leave", "Personal", "Other"].map(
                  (n) => (
                    <option key={n}>{n}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              First day
              <input
                type="date"
                required
                min={now}
                max="2100-12-30"
                value={from}
                onChange={(e) => {
                  start(e.target.value);
                  if (to < e.target.value) end(e.target.value);
                }}
              />
            </label>
            <label>
              Last day
              <input
                type="date"
                required
                min={from || now}
                max="2100-12-30"
                value={to}
                onChange={(e) => end(e.target.value)}
              />
            </label>
            <div className="segment">
              {["All habits", "Choose habits"].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={!!selected === !!i}
                  onClick={() => select(i ? [] : null)}
                >
                  {label}
                </button>
              ))}
            </div>
            {selected &&
              active.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className="breakChoice"
                  role="checkbox"
                  aria-checked={selected.includes(h.id)}
                  onClick={() =>
                    select(
                      selected.includes(h.id)
                        ? selected.filter((x) => x !== h.id)
                        : [...selected, h.id],
                    )
                  }
                >
                  {h.name}
                  {selected.includes(h.id) && <Check />}
                </button>
              ))}
            {conflict ? (
              <small role="alert">
                {conflict.name} already has a break on these dates.
              </small>
            ) : (
              to &&
              to >= from &&
              to <= "2100-12-30" && (
                <small>
                  Back on {dayLabel(add(to, 1))} · {picks.length} selected
                </small>
              )
            )}
            <button disabled={invalid} className="primary wide">
              Save break
            </button>
          </form>
        </details>
      )}
    </section>
  );
}

export function celebrate(options) {
  if (options?.quietFinish) return;
  const message = document.createElement("div");
  message.className = "finishNote";
  message.setAttribute("role", "status");
  message.textContent = "✓  All daily habits complete";
  document.querySelector(".finishNote")?.remove();
  document.body.append(message);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let i = 0; i < 32; i++) {
      const bit = document.createElement("i");
      bit.style.background = ["#f4925f", "#72c4a6", "#f6c75d", "#b095ec"][
        i % 4
      ];
      message.append(bit);
      const x =
        (i % 2 ? 1 : -1) *
        (30 + Math.random() * Math.min(340, innerWidth * 0.45));
      bit.animate?.(
        [
          { transform: "translate(0,0)", opacity: 0 },
          {
            transform:
              "translate(" +
              x * 0.7 +
              "px,-" +
              (40 + Math.random() * 62) +
              "px) rotate(210deg)",
            opacity: 1,
            offset: 0.32,
          },
          {
            transform: "translate(" + x + "px,150px) rotate(620deg)",
            opacity: 0,
          },
        ],
        {
          duration: 950 + Math.random() * 510,
          delay: i * 6,
          easing: "ease-out",
          fill: "both",
        },
      );
    }
  }
  setTimeout(() => message.remove(), 2400);
}

export function Landscape({ habits, day }) {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const refresh = () => setHour(new Date().getHours());
    const id = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const time =
    hour < 5 || hour >= 20
      ? "midnight"
      : hour < 11
        ? "dawn"
        : hour < 17
          ? "noon"
          : "dusk";
  const away = habits.some((h) => paused(h, day));
  return (
    <span
      aria-hidden="true"
      className={"landscape " + time + (away ? " coast" : "")}
    >
      <span className="scenery" />
      {away && (
        <svg
          viewBox="0 0 1000 220"
          preserveAspectRatio="none"
          className="shore"
        >
          <path fill="#5ea9a3" d="M0 132Q350 130 1000 131V220H0Z" />
          <path fill="#89cfc0" d="M0 164Q460 130 1000 180V220H0Z" />
          <path fill="#f9e0ac" d="M0 194Q540 175 754 194T1000 169V220H0Z" />
          <g fill="#21584d">
            <path d="M925 188Q937 119 891 65Q923 120 908 188Z" />
            <path d="M892 69Q864 5 793 69Q853 38 892 69Q831 42 825 119Q852 75 892 69Q913 21 981 45Q922 41 892 69Q952 49 972 109Q928 73 892 69M893 70Q902 29 867 12Q903 10 893 70" />
          </g>
          <path
            fill="#fff5de"
            d="M700 145h61l-15 8h-34zm25-42v38h-24zm4-13 29 51h-29z"
          />
        </svg>
      )}
      <span className="glints">
        {Array.from({ length: 14 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 51 + ((i * 17) % 48) + "%",
              top: 7 + ((i * 29) % 47) + "%",
              animationDelay: -i * 0.7 + "s",
            }}
          />
        ))}
      </span>
    </span>
  );
}
