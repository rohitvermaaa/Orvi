import { AppLinks, LinkPanel } from "./links.jsx";
import "./links.css";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Preferences } from "@capacitor/preferences";
import "@fontsource-variable/dm-sans";
import "./style.css";
import {
  SlidersHorizontal,
  Bike,
  Coffee,
  Camera,
  Brain,
  Bed,
  Leaf,
  Piano,
  Dog,
  Paintbrush,
  Languages,
  Wallet,
  Mountain,
  Dumbbell,
  BookOpen,
  Droplets,
  Flower2,
  Sparkles,
  CodeXml,
  Footprints,
  Apple,
  Heart,
  Music,
  PenLine,
  Sun,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ChartNoAxesColumn,
  LayoutGrid,
  X,
  Archive,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import {
  today,
  add,
  fmt,
  weekday,
  monday,
  month,
  shift,
  range,
  days,
  schedule,
  weekInfo,
  due,
  stats,
  streak,
} from "./dates.mjs";
const icons = [
  Dumbbell,
  BookOpen,
  Droplets,
  Flower2,
  Sparkles,
  CodeXml,
  Footprints,
  Apple,
  Heart,
  Music,
  PenLine,
  Sun,
  Bike,
  Coffee,
  Camera,
  Brain,
  Bed,
  Leaf,
  Piano,
  Dog,
  Paintbrush,
  Languages,
  Wallet,
  Mountain,
];
import {
  Appearance,
  useAppearance,
  Run,
  Heatmap,
  palette as colors,
  ink,
} from "./features.jsx";
const names = [
  "Orange",
  "Teal",
  "Blue",
  "Purple",
  "Pink",
  "Gold",
  "Green",
  "Indigo",
];
const num = (s) => Number(s.slice(-2));
const label = (s) => fmt(s, { month: "long", day: "numeric", year: "numeric" });
const percent = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const description = (r) =>
  r.mode === "daily"
    ? "Every day"
    : r.mode === "flex"
      ? r.count + (r.count === 1 ? " day a week" : " days a week")
      : days.filter((_, i) => r.days.includes(i)).join(", ");
const blank = { demo: false, habits: [] };
const tabs = ["Today", "Calendar", "Progress"];
function Badge({ h }) {
  const Icon = icons[h.icon];
  return (
    <span className="badge" style={{ "--ink": ink(h) }}>
      <Icon />
    </span>
  );
}
function Arrows({ on, stop = false }) {
  return (
    <div className="arrows">
      <button aria-label="Previous" onClick={() => on(-1)}>
        <ChevronLeft />
      </button>
      <button aria-label="Next" disabled={stop} onClick={() => on(1)}>
        <ChevronRight />
      </button>
    </div>
  );
}
function Meter({ done, goal }) {
  return (
    <div className="meter">
      <i style={{ width: percent(done, goal) + "%" }} />
    </div>
  );
}
function Modal({ close, children }) {
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section>
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}
function Editor({ remindersOn, demo, habit, now, close, save, remove }) {
  const [h, set] = useState(
    habit || { name: "", icon: 0, color: 0, log: [], id: String(Date.now()) },
  );
  const [r, rule] = useState(
    habit?.rules.at(-1) || {
      mode: "daily",
      days: [0, 2, 4],
      count: 3,
      from: now,
    },
  );
  const [confirm, ask] = useState(false);
  const change = (obj) => set({ ...h, ...obj });
  const update = (obj) => rule({ ...r, ...obj });
  function submit(e) {
    e.preventDefault();
    let rules = h.rules || [];
    const old = rules.at(-1);
    if (!old) rules = [r];
    else if (description(old) !== description(r)) {
      const effective =
        old.mode === "flex" && r.mode === "flex" ? monday(now) : now;
      const from = old.from > effective ? old.from : effective;
      rules = [...rules.filter((a) => a.from < from), { ...r, from }];
    }
    save({ ...h, name: h.name.trim(), rules });
  }
  return (
    <Modal close={close}>
      <h2>{habit ? "Edit habit" : "New habit"}</h2>
      {confirm ? (
        <>
          <p>Delete {h.name} and all its check-ins? This cannot be undone.</p>
          <button className="primary" onClick={() => remove(h)}>
            Delete permanently
          </button>{" "}
          <button onClick={() => ask(false)}>Cancel</button>
        </>
      ) : (
        <form onSubmit={submit}>
          {demo && (
            <small>
              {habit
                ? "This is a sample habit. Changes are saved in the demo."
                : "Your first habit replaces the sample habits and their history."}
            </small>
          )}
          <label>
            Habit name
            <input
              required
              maxLength={60}
              placeholder="e.g. Read 20 pages"
              value={h.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <b>Icon</b>
          <div className="picker">
            {icons.map((I, i) => (
              <button
                type="button"
                aria-label={I.displayName || "Icon " + i}
                key={i}
                aria-pressed={i === h.icon}
                onClick={() => change({ icon: i })}
              >
                <I />
              </button>
            ))}
          </div>
          <label className="spread">
            Color{" "}
            <span className="custom">
              Custom{" "}
              <input
                type="color"
                aria-label="Custom color"
                value={ink(h)}
                onChange={(e) => change({ tint: e.target.value })}
              />
            </span>
          </label>
          <div className="colors">
            {colors.map((c, i) => (
              <button
                type="button"
                key={c}
                aria-label={names[i]}
                style={{ background: c }}
                onClick={() => change({ color: i, tint: null })}
              >
                {!h.tint && h.color === i && <Check />}
              </button>
            ))}
          </div>
          <b>Repeat</b>
          <div className="segment">
            {["daily", "days", "flex"].map((m, i) => (
              <button
                type="button"
                key={m}
                aria-pressed={m === r.mode}
                onClick={() => update({ mode: m })}
              >
                {["Every day", "Pick days", "Weekly goal"][i]}
              </button>
            ))}
          </div>
          {r.mode === "days" && (
            <div className="choices">
              {days.map((d, i) => (
                <button
                  type="button"
                  key={d}
                  aria-pressed={r.days.includes(i)}
                  onClick={() =>
                    update({
                      days: r.days.includes(i)
                        ? r.days.filter((x) => x !== i)
                        : [...r.days, i],
                    })
                  }
                >
                  {d}
                </button>
              ))}
            </div>
          )}
          {r.mode === "flex" && (
            <div className="weeklyPick">
              <b>Days per week</b>
              <div className="choices">
                {days.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={r.count === i + 1}
                    onClick={() => update({ count: i + 1 })}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <small>
                At least {r.count} {r.count === 1 ? "day" : "days"}, any Monday
                through Sunday. One check-in per date. Extra days are optional.
              </small>
            </div>
          )}
          {!habit ? (
            <label>
              Start date
              <input
                type="date"
                required
                min="1900-01-01"
                max="2100-12-31"
                value={r.from}
                onChange={(e) => update({ from: e.target.value })}
              />
            </label>
          ) : (
            <small>
              {r.mode === "flex" && habit.rules.at(-1).mode === "flex"
                ? "Count changes apply to this week. Previous weeks stay saved."
                : "Schedule changes apply from today. Past check-ins stay saved."}
            </small>
          )}
          <details className="reminderEdit" open={!!habit?.reminders?.length}>
            <summary>Reminders · {h.reminders?.length || "Off"}</summary>
            <Times
              values={h.reminders || []}
              onChange={(reminders) => change({ reminders })}
            />
            <small>
              {remindersOn
                ? "Only on scheduled days until checked off."
                : "Turn on reminders with the bell on Today to receive alerts."}
            </small>
          </details>
          <button
            className="primary wide"
            disabled={!h.name.trim() || (r.mode === "days" && !r.days.length)}
          >
            {habit ? "Save changes" : "Create habit"}
          </button>
          {habit && (
            <div className="spread">
              <button
                type="button"
                onClick={() =>
                  save({
                    ...h,
                    end: h.end
                      ? undefined
                      : h.log.includes(now)
                        ? add(now, 1)
                        : now,
                  })
                }
              >
                <Archive />
                {h.end ? "Restore" : "Archive"}
              </button>
              <button type="button" onClick={() => ask(true)}>
                <Trash2 />
                Delete
              </button>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
import { Bell as ReminderBell } from "lucide-react";
import { Times, Cards, useAlerts, Extras } from "./extras.jsx";
import { metrics } from "./reminders.mjs";
import { Session, AccountButton } from "./account.jsx";
function App({ initial, account, remember, profile }) {
  const [local, set] = useState(initial),
    [now, time] = useState(today),
    [day, pick] = useState(now),
    [tab, go] = useState(0),
    [period, view] = useState(0),
    [modal, open] = useState(null),
    [error, warn] = useState(false);
  useEffect(() => {
    const show = (e) => {
      if (e.data === "orvi-today") {
        open(null);
        pick(today());
        go(0);
      }
    };
    navigator.serviceWorker?.addEventListener("message", show);
    return () => navigator.serviceWorker?.removeEventListener("message", show);
  }, []);
  const data = account.data || local;
  const habits = data.habits;
  const options = data.options || {};
  useAppearance(options, modal);
  const runs = React.useMemo(
    () => new Map(habits.map((h) => [h.id, streak(h, now)])),
    [habits, now],
  );
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);
  useEffect(() => {
    const id = setInterval(() => {
      const n = today();
      if (n !== now) {
        time(n);
        if (day === now) pick(n);
      }
    }, 15000);
    return () => clearInterval(id);
  }, [now, day]);
  function commit(next) {
    next = { options, ...next };
    open(null);
    if (account.user) {
      warn(false);
      try {
        account.save(data, next).catch(() => warn(true));
      } catch {
        warn(true);
      }
      return;
    }
    set(next);
    remember(next);
    writes = writes
      .then(() =>
        Preferences.set({ key: "orvi1", value: JSON.stringify(next) }),
      )
      .then(() => warn(false))
      .catch(() => warn(true));
  }
  async function reset() {
    if (account.user) {
      if (account.pending || account.cached || !account.reset)
        throw Error("Wait for sync");
      await account.reset();
    } else {
      const empty = { ...blank, options: { resetId: String(Date.now()) } };
      const pending = writes.then(() =>
        Preferences.set({ key: "orvi1", value: JSON.stringify(empty) }),
      );
      writes = pending.catch(() => {});
      await pending;
      remember(empty);
      set(empty);
    }
    alerts.change(false);
    warn(false);
    open(null);
    view(0);
    pick(today());
    go(0);
  }
  function save(h) {
    const list = data.demo && modal === "new" ? [] : habits;
    commit({
      demo: data.demo && modal !== "new",
      habits: list.some((x) => x.id === h.id)
        ? list.map((x) => (x.id === h.id ? h : x))
        : [...list, h],
    });
  }
  function toggle(h, s) {
    if (s > now) return;
    const log = h.log.includes(s)
      ? h.log.filter((x) => x !== s)
      : [...h.log, s];
    save({ ...h, log });
  }
  const alerts = useAlerts(data, now, account.user?.uid || "guest", runs);
  const cards = metrics(habits, now, runs);
  const visible = (s) => habits.filter((h) => due(h, s) || h.log.includes(s));
  const count = (s) => visible(s).filter((h) => h.log.includes(s)).length;
  const list = visible(day),
    done = count(day),
    week = range(monday(day), 7);
  const extras = habits.filter(
    (h) => schedule(h, day)?.mode === "flex" && !list.includes(h),
  );
  const monthDays = range(month(day), num(add(shift(day, 1), -1)));
  const summary = (dates) =>
    habits.map((h) => ({ ...h, ...stats(h, dates) })).filter((h) => h.goal);
  const total = (rows) =>
    rows.reduce((a, h) => ({ done: a.done + h.done, goal: a.goal + h.goal }), {
      done: 0,
      goal: 0,
    });
  const weekly = total(summary(week));
  const rows = summary(period ? monthDays : week),
    all = total(rows);
  function calendar(full) {
    return (
      <section className={"panel calendar " + (full ? "full" : "")}>
        <div className="spread">
          <h3>{fmt(day, { month: "long", year: "numeric" })}</h3>
          <Arrows on={(i) => pick(shift(day, i))} />
        </div>
        <div className="grid">
          {days.map((d) => (
            <small key={d}>{d.slice(0, full ? 3 : 1)}</small>
          ))}
          {monthDays.map((s, i) => (
            <button
              key={s}
              style={i ? {} : { gridColumn: weekday(s) + 1 }}
              onClick={() => {
                pick(s);
                go(0);
              }}
              aria-label={label(s)}
              className={s === day ? "selected" : s === now ? "current" : ""}
            >
              {num(s)}
              <span className="dots">
                {habits
                  .filter((h) => h.log.includes(s))
                  .map((h) => (
                    <i key={h.id} style={{ background: ink(h) }} />
                  ))}
              </span>
            </button>
          ))}
        </div>
        {full && (
          <div className="legend">
            {habits.map((h) => (
              <small key={h.id}>
                <i style={{ background: ink(h) }} />
                {h.name}
              </small>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <>
      <header>
        <div className="shell spread">
          <button
            className="brand"
            onClick={() => {
              go(0);
              pick(now);
            }}
          >
            <img src="/mark.svg" alt="" />
            Orvi
          </button>
          <nav>
            {[LayoutGrid, CalendarDays, ChartNoAxesColumn].map((Icon, i) => (
              <button
                key={i}
                aria-pressed={tab === i}
                onClick={() => {
                  go(i);
                  if (!i) pick(now);
                }}
              >
                <Icon />
                {tabs[i]}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button
              className="appearance"
              aria-label="Reminders and widgets"
              title="Reminders and widgets"
              onClick={() => open("tools")}
            >
              <ReminderBell />
            </button>
            <AccountButton account={account} onClick={() => open("account")} />
            <button
              className="appearance"
              aria-label="Appearance"
              onClick={() => open("appearance")}
            >
              <SlidersHorizontal />
            </button>
            <button className="primary" onClick={() => open("new")}>
              <Plus />
              New habit
            </button>
          </div>
        </div>
      </header>
      <main key={tab} className="shell">
        {error && (
          <p role="alert">
            {account.user
              ? "Could not sync this change. Check your connection and retry."
              : "Changes could not be saved. Check device storage."}
          </p>
        )}
        {!tab ? (
          <>
            <div className="hero">
              <div>
                <div className="date">
                  <CalendarDays />
                  {fmt(day, { weekday: "long", month: "long", day: "numeric" })}
                </div>
                <h1>
                  {day === now ? (
                    "Today"
                  ) : day === add(now, -1) ? (
                    "Yesterday"
                  ) : day === add(now, 1) ? (
                    "Tomorrow"
                  ) : (
                    <span className="calendarTitle">
                      {fmt(day, { month: "long", day: "numeric" })}
                    </span>
                  )}
                </h1>
                {!habits.length ? (
                  <span>Start with one small habit.</span>
                ) : (
                  <>
                    <div className="spread">
                      <span>
                        {!list.length && extras.length
                          ? "Weekly goals met"
                          : `${done} of ${list.length} habits completed`}
                      </span>
                      <strong>
                        {!list.length && extras.length
                          ? 100
                          : percent(done, list.length)}
                        %
                      </strong>
                    </div>
                    <Meter
                      done={done || (!list.length && extras.length ? 1 : 0)}
                      goal={list.length || 1}
                    />
                  </>
                )}
              </div>
            </div>
            <AppLinks open={open} />
            {day === now && options.widgets?.length > 0 && (
              <Cards
                cards={cards}
                selected={options.widgets}
                act={(i, c) => {
                  if (i === 1 && c.habit) toggle(c.habit, day);
                  else go(2);
                }}
              />
            )}
            <div className="layout">
              <div>
                <section className="panel strip">
                  <button
                    aria-label="Previous week"
                    onClick={() => pick(add(day, -7))}
                  >
                    <ChevronLeft />
                  </button>
                  {week.map((s) => (
                    <button
                      className={
                        s === day ? "selected" : s === now ? "current" : ""
                      }
                      key={s}
                      onClick={() => pick(s)}
                      aria-label={label(s)}
                    >
                      <small>{days[weekday(s)]}</small>
                      {num(s)}
                      <span className={"point " + (count(s) ? "hit" : "")} />
                    </button>
                  ))}
                  <button
                    aria-label="Next week"
                    onClick={() => pick(add(day, 7))}
                  >
                    <ChevronRight />
                  </button>
                </section>
                <div className="spread title">
                  <h2>
                    {day === now ? "My habits" : "Habits"}{" "}
                    <em>{list.length}</em>
                    {data.demo && (
                      <small style={{ marginLeft: 10, letterSpacing: 0 }}>
                        Sample
                      </small>
                    )}
                  </h2>
                  <button
                    onClick={() => (day === now ? open("manage") : pick(now))}
                  >
                    {day === now ? "Manage" : "Back to today"}
                  </button>
                </div>
                {!list.length && !extras.length && (
                  <section className="panel empty">
                    <h3>
                      {habits.length
                        ? "Nothing scheduled for this day"
                        : "What would you like to start?"}
                    </h3>
                    <button className="primary" onClick={() => open("new")}>
                      <Plus />
                      New habit
                    </button>
                  </section>
                )}
                {[...list, ...extras].map((h) => {
                  const checked = h.log.includes(day),
                    r = schedule(h, day),
                    w = weekInfo(h, day);
                  return (
                    <article
                      className="panel row"
                      key={h.id}
                      style={{ "--ink": ink(h) }}
                    >
                      <button className="name" onClick={() => open(h)}>
                        <Badge h={h} />
                        <div>
                          <strong>{h.name}</strong>
                          <small>
                            {r?.mode === "flex"
                              ? w.done +
                                "/" +
                                w.goal +
                                " this week" +
                                (extras.includes(h)
                                  ? " · Optional extra"
                                  : w.done >= w.goal
                                    ? " · Goal met"
                                    : " · Any days")
                              : r
                                ? description(r)
                                : "Completed"}
                          </small>
                        </div>
                      </button>
                      {!options.hideStreaks && day === now && (
                        <Run value={runs.get(h.id)} />
                      )}
                      <button
                        role="checkbox"
                        aria-label={h.name}
                        aria-checked={checked}
                        className="check"
                        disabled={day > now}
                        onClick={() => toggle(h, day)}
                      >
                        {checked && <Check strokeWidth={3} />}
                      </button>
                    </article>
                  );
                })}
                {day > now && <p>Check-ins open on the day.</p>}
              </div>
              <aside>
                <section className="panel weekly">
                  <div className="spread">
                    <h3>
                      {week.includes(now) ? "This week" : "Week overview"}
                    </h3>
                    <button
                      aria-label="View progress"
                      onClick={() => {
                        view(0);
                        go(2);
                      }}
                    >
                      <ArrowUpRight />
                    </button>
                  </div>
                  <div className="score">
                    {percent(weekly.done, weekly.goal)}%{" "}
                    <small>
                      {weekly.done} of {weekly.goal} completed
                    </small>
                  </div>
                  <div className="bars">
                    {week.map((s) => (
                      <button
                        key={s}
                        onClick={() => pick(s)}
                        title={count(s) + " completed"}
                      >
                        <div>
                          <i
                            style={{
                              height:
                                percent(count(s), visible(s).length) + "%",
                            }}
                          />
                        </div>
                        <small>{days[weekday(s)].slice(0, 1)}</small>
                      </button>
                    ))}
                  </div>
                </section>
                {calendar(false)}
              </aside>
            </div>
          </>
        ) : tab === 1 ? (
          <>
            <h1>Calendar</h1>
            <p>Select a date to see or update your habits.</p>
            {calendar(true)}
          </>
        ) : (
          <>
            <div className="spread heading">
              <h1>Progress</h1>
              <div className="segment">
                {["Weekly", "Monthly"].map((s, i) => (
                  <button
                    key={s}
                    aria-pressed={period === i}
                    onClick={() => view(i)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <section className="panel report">
              <div className="spread">
                <h3>
                  {period
                    ? fmt(day, { month: "long", year: "numeric" })
                    : fmt(week[0], { month: "short", day: "numeric" }) +
                      " – " +
                      label(week[6])}
                </h3>
                <Arrows
                  on={(i) => pick(period ? shift(day, i) : add(day, i * 7))}
                />
              </div>
              <h1>{percent(all.done, all.goal)}%</h1>
              <p>
                {all.done} of {all.goal} planned check-ins completed
              </p>
              <Meter {...all} />
            </section>
            <Heatmap
              now={now}
              habits={habits}
              visit={(s) => {
                pick(s);
                go(0);
              }}
            />
            {rows.map((h) => (
              <section
                className="panel result"
                key={h.id}
                style={{ "--ink": ink(h) }}
              >
                <div className="spread">
                  <Badge h={h} />
                  <strong>{h.name}</strong>
                  <small>
                    {h.done} / {h.goal}
                  </small>
                  <b>{percent(h.done, h.goal)}%</b>
                </div>
                <Meter {...h} />
                <Run detail value={runs.get(h.id)} />
              </section>
            ))}
            <p>
              Extra check-ins appear on the calendar. Progress counts up to the
              weekly goal. Flexible weekly goals count completed days first,
              then the last available days of the week.
            </p>
          </>
        )}
        {data.demo && (
          <div className="demo">
            Sample habits · Creating your first habit clears these examples.{" "}
            <button
              onClick={() => {
                commit(blank);
                pick(now);
                go(0);
              }}
            >
              Start fresh
            </button>
          </div>
        )}
      </main>
      {alerts.alert && (
        <div className="alertBar spread" role="status">
          <button
            onClick={() => {
              open(null);
              go(0);
              pick(now);
              alerts.setAlert("");
            }}
          >
            <ReminderBell />
            {alerts.alert}
          </button>
          <button aria-label="Dismiss" onClick={() => alerts.setAlert("")}>
            <X />
          </button>
        </div>
      )}
      {modal === "share" || modal === "install" ? (
        <Modal close={() => open(null)}>
          <LinkPanel install={modal === "install"} />
        </Modal>
      ) : modal === "tools" ? (
        <Modal close={() => open(null)}>
          <Extras
            data={data}
            alerts={alerts}
            cards={cards}
            commit={commit}
            edit={open}
            initialTab={0}
          />
        </Modal>
      ) : modal === "account" ? (
        <Modal close={() => open(null)}>
          {profile({ commit, reset, close: () => open(null) })}
        </Modal>
      ) : modal === "appearance" ? (
        <Modal close={() => open(null)}>
          <Appearance
            options={options}
            save={(prefs) => commit({ ...data, options: prefs })}
          />
        </Modal>
      ) : modal === "manage" ? (
        <Modal close={() => open(null)}>
          <h2>Manage habits</h2>
          <p>Select a habit to edit its schedule or archive it.</p>
          {habits.map((h) => (
            <button className="name manage" key={h.id} onClick={() => open(h)}>
              <Badge h={h} />
              <div>
                {h.name}
                <small>
                  {h.end
                    ? "Archived"
                    : label(h.rules[0].from) +
                      " · " +
                      description(h.rules.at(-1))}
                </small>
              </div>
              <ChevronRight />
            </button>
          ))}
          <button className="primary wide" onClick={() => open("new")}>
            New habit
          </button>
        </Modal>
      ) : (
        modal && (
          <Editor
            remindersOn={alerts.enabled}
            demo={data.demo}
            now={now}
            habit={modal === "new" ? null : modal}
            close={() => open(null)}
            save={save}
            remove={(h) =>
              commit({ ...data, habits: habits.filter((x) => x.id !== h.id) })
            }
          />
        )
      )}
    </>
  );
}
function initialGuest(value) {
  const saved = value ? JSON.parse(value) : blank;
  return saved.demo ? { ...blank, options: saved.options || {} } : saved;
}
let writes = Promise.resolve();
const root = createRoot(document.querySelector("#root"));
Preferences.get({ key: "orvi1" })
  .then(({ value }) =>
    root.render(<Session App={App} initial={initialGuest(value)} />),
  )
  .catch(() =>
    root.render(
      <p>Unable to open saved habits. Enable local storage and reload.</p>,
    ),
  );
