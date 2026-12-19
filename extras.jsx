import React, { useEffect, useState } from "react";
import { registerPlugin, Capacitor } from "@capacitor/core";
import {
  Bell,
  Plus,
  X,
  Check,
  ChartNoAxesColumn,
  Flame,
  CircleCheck,
  ArrowUpRight,
  Share2,
} from "lucide-react";
import { today, days, range, streak } from "./dates.mjs";
import { plan, metrics, at } from "./reminders.mjs";
import "./extras.css";
const bridge = registerPlugin("OrviDevice");
const native = Capacitor.isNativePlatform();
const icons = [CircleCheck, ArrowUpRight, ChartNoAxesColumn, Flame];
const defaults = [{ time: "22:00", offset: 0 }];
const site = "https://orvi-daily-7c42a.web.app/";
function timeText(ms) {
  return Number.isFinite(ms)
    ? new Date(ms).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
}
async function show(body, tag) {
  if (!("Notification" in window) || Notification.permission !== "granted")
    return false;
  const sw = await navigator.serviceWorker?.getRegistration();
  const options = { body, tag, icon: "/icon-192.png" };
  if (sw?.active) await sw.showNotification("Orvi", options);
  else new Notification("Orvi", options);
  return true;
}
export function useAlerts(data, now, uid, runs) {
  const [alert, setAlert] = useState("");
  const deviceKey = "orvi-notify-" + uid;
  const consent = data.options?.resetId ? "yes-" + data.options.resetId : "yes";
  const [enabled, enable] = useState(
    () => localStorage.getItem(deviceKey) === consent,
  );
  const daily = data.options?.daily ?? defaults;
  function change(value) {
    localStorage.setItem(deviceKey, value ? consent : "no");
    if (!value) localStorage.removeItem(deviceKey + "-last");
    enable(value);
    setAlert("");
  }
  useEffect(() => {
    const events = enabled
      ? plan(data.habits, daily, now, native ? 30 : 1)
      : [];
    if (native) {
      const snapshots = {};
      if (Capacitor.getPlatform() === "android") {
        for (const s of range(now, 30)) {
          const cards = metrics(
            data.habits,
            s,
            s === now
              ? runs
              : new Map(data.habits.map((h) => [h.id, streak(h, s)])),
          );
          snapshots[s] = cards.map(({ title, value, note }) => ({
            title,
            value,
            note,
          }));
        }
      }
      bridge
        .update({
          alerts: events.filter((e) => e.ms > Date.now()).slice(0, 60),
          snapshots,
        })
        .catch(() => setAlert("Could not refresh scheduled reminders."));
    }
    function check() {
      const ms = Date.now();
      for (const event of events) {
        if (event.ms > ms || ms - event.ms >= 60000) continue;
        const token = deviceKey + "-last";
        if (localStorage.getItem(token) === String(event.ms)) continue;
        localStorage.setItem(token, String(event.ms));
        setAlert(event.body);
        if (!native && document.hidden)
          show(event.body, token + event.ms).catch(() => {});
      }
    }
    if (!enabled) return;
    check();
    const timer = setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [data, now, enabled, uid]);
  return { alert, setAlert, enabled, change, daily };
}
export function Times({ values, onChange, daily = false }) {
  const update = (i, patch) =>
    onChange(values.map((v, j) => (i === j ? { ...v, ...patch } : v)));
  return (
    <div className="times">
      {values.map((r, i) => (
        <div className="alarm" key={i}>
          <div className="spaceTime">
            <input
              aria-label={"Reminder time " + (i + 1)}
              type="time"
              required
              value={r.time}
              onChange={(e) => update(i, { time: e.target.value })}
            />
            {!daily && (
              <select
                aria-label={"Offset " + (i + 1)}
                value={r.custom ? "custom" : r.offset || 0}
                onChange={(e) =>
                  update(
                    i,
                    e.target.value === "custom"
                      ? { custom: true, offset: -30 }
                      : { custom: false, offset: Number(e.target.value) },
                  )
                }
              >
                {[
                  -120, -60, -45, -30, -15, -10, -5, 0, 5, 10, 15, 30, 45, 60,
                  120,
                ].map((m) => (
                  <option value={m} key={m}>
                    {m
                      ? Math.abs(m) + " min " + (m < 0 ? "before" : "after")
                      : "At this time"}
                  </option>
                ))}
                <option value="custom">Custom…</option>
              </select>
            )}
            <button
              type="button"
              aria-label="Remove reminder"
              onClick={() => onChange(values.filter((_, j) => j !== i))}
            >
              <X />
            </button>
          </div>
          {!daily && r.custom && (
            <div className="spaceTime fine">
              <input
                aria-label="Minutes"
                type="number"
                min="1"
                max="1439"
                required
                value={Math.abs(r.offset) || ""}
                onChange={(e) =>
                  update(i, {
                    offset:
                      (r.offset < 0 || Object.is(r.offset, -0) ? -1 : 1) *
                      Number(e.target.value),
                  })
                }
              />
              <select
                aria-label="Direction"
                value={
                  r.offset < 0 || Object.is(r.offset, -0) ? "before" : "after"
                }
                onChange={(e) =>
                  update(i, {
                    offset:
                      (e.target.value === "before" ? -1 : 1) *
                      Math.abs(r.offset),
                  })
                }
              >
                <option value="before">min before</option>
                <option value="after">min after</option>
              </select>
            </div>
          )}
          {daily ? (
            <div className="choices">
              {days.map((d, j) => {
                const active = r.days || [0, 1, 2, 3, 4, 5, 6];
                return (
                  <button
                    type="button"
                    aria-label={d}
                    key={j}
                    aria-pressed={active.includes(j)}
                    onClick={() =>
                      update(i, {
                        days: active.includes(j)
                          ? active.filter((x) => x !== j)
                          : [...active, j],
                      })
                    }
                  >
                    {d[0]}
                  </button>
                );
              })}
            </div>
          ) : r.offset !== 0 && r.time ? (
            <small>
              Alert at {timeText(at(today(), r))}
              {new Date(at(today(), r)).getDate() !== new Date().getDate()
                ? r.offset < 0
                  ? " the day before"
                  : " the next day"
                : ""}
            </small>
          ) : null}
        </div>
      ))}
      <button
        type="button"
        className="textAction"
        onClick={() =>
          onChange([...values, { time: daily ? "22:00" : "09:00", offset: 0 }])
        }
      >
        <Plus />
        Add {daily ? "check-in" : "reminder"}
      </button>
    </div>
  );
}
export function Cards({ cards, selected, act, preview = false }) {
  return (
    <div className={"quickCards " + (preview ? "preview" : "")}>
      {cards.map((c, i) => {
        if (!preview && !selected.includes(i)) return null;
        const Icon = icons[i];
        return (
          <button
            type="button"
            key={i}
            className={"quick q" + i}
            aria-pressed={preview ? selected.includes(i) : undefined}
            onClick={() => act(i, c)}
          >
            <span className="spread">
              <Icon />
              {preview && selected.includes(i) && <Check />}
            </span>
            <small>
              {!preview && i === 1 && c.habit ? "Tap to complete" : c.title}
            </small>
            <strong>{c.value}</strong>
            {i === 2 ? (
              <span className="sparks" aria-label={c.note}>
                {c.counts.map((n, j) => (
                  <i
                    key={j}
                    style={{
                      height:
                        Math.max(15, (n * 100) / Math.max(1, ...c.counts)) +
                        "%",
                      opacity: n ? 1 : 0.2,
                    }}
                  />
                ))}
              </span>
            ) : (
              <small>{c.note}</small>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Extras({ data, alerts, cards, commit, edit, initialTab }) {
  const [tab, select] = useState(initialTab);
  const [message, say] = useState("");
  const [daily, setDaily] = useState(alerts.daily);
  const [widgets, choose] = useState(data.options?.widgets || []);
  const [on, setOn] = useState(alerts.enabled);
  async function permission() {
    try {
      if (native) return (await bridge.authorize()).allowed;
      if (!("Notification" in window)) return false;
      return (await Notification.requestPermission()) === "granted";
    } catch {
      return false;
    }
  }
  async function test() {
    if (await permission()) {
      try {
        if (native) await bridge.test();
        else if (!(await show("Your reminders are ready.", "orvi-test")))
          throw Error();
        say(
          Capacitor.getPlatform() === "ios"
            ? "Lock your screen to see the test in 5 seconds."
            : "Test sent. Check your notifications.",
        );
        return;
      } catch {}
    }
    say("System alerts unavailable. Orvi can still show reminders while open.");
  }
  async function save(e, habit) {
    e.preventDefault();
    let granted = true;
    if (on && !alerts.enabled) {
      granted = await permission();
    }
    alerts.change(on);
    if (!granted)
      alerts.setAlert(
        "Only in-app reminders are available. Check notification permissions in device settings.",
      );
    commit({ ...data, options: { ...data.options, daily, widgets } });
    if (habit) edit(habit);
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: "Orvi", url: site });
      else {
        await navigator.clipboard.writeText(site);
        say("Link copied.");
      }
    } catch (e) {
      if (e.name !== "AbortError") say(site);
    }
  }
  return (
    <form className="tools" onSubmit={save}>
      <h2>Personalize Orvi</h2>
      <div className="segment">
        {["Reminders", "Widgets"].map((s, i) => (
          <button
            type="button"
            key={s}
            aria-pressed={tab === i}
            onClick={() => select(i)}
          >
            {s}
          </button>
        ))}
      </div>
      {!tab ? (
        <>
          <button
            className="spread switch"
            type="button"
            role="switch"
            aria-checked={on}
            onClick={() => setOn(!on)}
          >
            Reminders on this device
            <i />
          </button>
          <small>
            {native
              ? "Reminders are refreshed when you open Orvi, up to 60 alerts over 30 days. Delivery may vary with device settings."
              : "Keep Orvi open for reminders. Your browser may pause alerts in the background. Closed apps won’t receive them."}
          </small>
          <b>Daily check-in</b>
          <small>
            Only when you have unfinished habits. Times follow this device’s
            clock.
          </small>
          <Times values={daily} onChange={setDaily} daily />
          <button type="button" className="textAction" onClick={test}>
            <Bell />
            Test notification
          </button>
          {message && <small role="status">{message}</small>}
          <b>Habit reminders</b>
          <small>
            Set a time and choose how early or late to be reminded in each
            habit’s editor.
          </small>
          {data.habits
            .filter((h) => !h.end)
            .map((h) => (
              <button
                type="button"
                key={h.id}
                className="spread habitLink"
                disabled={daily.some((d) => !d.time || d.days?.length === 0)}
                onClick={(e) => save(e, h)}
              >
                {h.name}
                <small>{h.reminders?.length || "Set time"} ›</small>
              </button>
            ))}
        </>
      ) : (
        <>
          <small>
            Select cards to pin under Today’s landscape. Tap again to remove.
          </small>
          <Cards
            preview
            selected={widgets}
            cards={cards}
            act={(i) =>
              choose(
                widgets.includes(i)
                  ? widgets.filter((x) => x !== i)
                  : [...widgets, i],
              )
            }
          />
          <small>
            These cards appear inside Orvi. Android home-screen widgets require
            the native Android app.
          </small>
        </>
      )}
      <div className="toolsSave">
        <button
          className="primary wide"
          disabled={daily.some((d) => !d.time || d.days?.length === 0)}
        >
          Save preferences
        </button>
      </div>
      <button className="shareOrvi" type="button" onClick={share}>
        <Share2 />
        Share Orvi
      </button>
      {message && tab === 1 && <small role="status">{message}</small>}
    </form>
  );
}
