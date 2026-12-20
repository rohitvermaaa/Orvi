import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
} from "lucide-react";
import { fmt, streak } from "./dates.mjs";
import { history, recap, countLabel } from "./report-data.mjs";
import "./reports.css";

function Records({ record, habits, now }) {
  const runs = habits
    .map((h) => ({ ...streak(h, now), name: h.name }))
    .filter((r) => r.best)
    .sort((a, b) => b.best - a.best);
  const rows = [
    ["Check-ins", record.all.toLocaleString("en-US")],
    ["Active days", record.active.size.toLocaleString("en-US")],
    ...["day", "week", "month"].map((k) => {
      const p = record[k];
      const start = k === "month" ? p.key + "-01" : p.key;
      return [
        "Best " +
          k +
          " · " +
          (k === "week" ? "from " : "") +
          fmt(start, {
            day: k === "month" ? undefined : "numeric",
            month: "short",
            year: "numeric",
          }),
        countLabel(p.n, "check-in"),
      ];
    }),
  ];
  for (const unit of ["day", "week"]) {
    const winner = runs.find((r) => r.unit === unit);
    if (winner)
      rows.push([
        "Best " +
          (unit === "day" ? "daily" : "weekly") +
          " streak · " +
          winner.name,
        countLabel(winner.best, unit),
      ]);
  }
  return (
    <div className="recordBox">
      <h3>Personal records</h3>
      <small>All time · Includes archived habits</small>
      <dl>
        {rows.map(([key, val]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{val}</dd>
          </div>
        ))}
      </dl>
      <small>
        Best periods count all check-ins. Streaks use each habit’s current
        schedule type and skip breaks.
      </small>
    </div>
  );
}

// Render a local share card without account information, dates of activity or habit names.
function drawCard(canvas, data) {
  const c = canvas.getContext("2d");
  const { year, months, total, days, longest, best } = data;
  const gradient = c.createLinearGradient(0, 0, 0, 1350);
  gradient.addColorStop(0, "#fbdba9");
  gradient.addColorStop(0.45, "#fff6e3");
  gradient.addColorStop(1, "#fffaf2");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1080, 1350);
  function label(s, x, y, size, weight = 550, color = "#16372f") {
    c.fillStyle = color;
    c.font = weight + " " + size + 'px "DM Sans Variable",sans-serif';
    c.fillText(s, x, y, 930);
  }
  c.fillStyle = "#fff6cf";
  c.beginPath();
  c.arc(856, 207, 127, 0, Math.PI * 2);
  c.fill();
  for (const [path, color] of [
    ["M0 344 Q250 291 510 320 T1080 178 V495 H0Z", "#ec975e"],
    ["M0 321 Q336 251 624 373 T1080 291 V495 H0Z", "#9c9f73"],
    ["M0 390 Q280 316 460 410 T1080 315 V495 H0Z", "#476c55"],
    ["M0 427 Q438 536 775 426 T1080 418 V495 H0Z", "#16372f"],
  ]) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  label("Orvi Wrapped", 72, 117, 59, 720);
  label(year, 64, 270, 144, 750);
  label(total.toLocaleString("en-US"), 70, 681, 154, 750);
  label("Total check-ins", 75, 742, 44);
  const max = Math.max(...months);
  months.forEach((n, i) => {
    const x = 75 + i * 79,
      h = Math.max(7, Math.round((n * 174) / max));
    c.fillStyle = n === max ? "#e86137" : n ? "#6b9581" : "#e8e1d6";
    c.beginPath();
    c.roundRect(x, 997 - h, 52, h, Math.min(16, h / 2));
    c.fill();
    label("JFMAMJJASOND"[i], x + 12, 1049, 36);
  });
  label(
    countLabel(days, "active day") + "   ·   " + longest + " in a row",
    73,
    1142,
    48,
    680,
  );
  label("Top month by check-ins · " + best, 74, 1207, 39);
  label("useorvi.web.app", 75, 1301, 34, 600, "#b14b29");
}

function Wrapped({ record, now }) {
  const current = +now.slice(0, 4);
  const [year, select] = useState(current);
  const [file, prepare] = useState(null);
  const [message, notify] = useState("");
  const ref = useRef(null);
  const data = useMemo(() => recap(record, year), [record, year]);
  useEffect(() => {
    let live = true;
    prepare(null);
    notify("");
    if (!data.total) return;
    document.fonts.ready.then(() => {
      if (!live) return;
      drawCard(ref.current, data);
      ref.current.toBlob((blob) => {
        if (!live) return;
        if (!blob) {
          notify("Could not prepare your image. Try again.");
          return;
        }
        prepare(
          new File([blob], "Orvi-Wrapped-" + year + ".png", {
            type: "image/png",
          }),
        );
      });
    });
    return () => {
      live = false;
    };
  }, [data, year]);
  function save() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  async function share() {
    try {
      await navigator.share({ files: [file], title: "Orvi Wrapped " + year });
    } catch (error) {
      if (error.name !== "AbortError")
        notify("Use Save image to share this card.");
    }
  }
  return (
    <div className="recordBox">
      <div className="spread">
        <h3>Year in review</h3>
        <div className="reviewYear">
          <button
            aria-label="Earlier review year"
            disabled={year <= Number(record.sorted[0]?.slice(0, 4) || current)}
            onClick={() => select(year - 1)}
          >
            <ChevronLeft />
          </button>
          <strong>{year}</strong>
          <button
            aria-label="Later review year"
            disabled={year >= current}
            onClick={() => select(year + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      {data.total ? (
        <div className="reviewLayout">
          <canvas
            role="img"
            aria-label={
              "Orvi Wrapped " +
              year +
              " · " +
              countLabel(data.total, "check-in") +
              " · " +
              countLabel(data.days, "active day") +
              " · " +
              data.longest +
              " consecutive · Top month " +
              data.best
            }
            width="1080"
            height="1350"
            ref={ref}
          />
          <div>
            <h2>Orvi Wrapped</h2>
            <p>
              {year === current ? "Your year so far. " : ""}You checked in on{" "}
              {countLabel(data.days, "day")}. Your longest run was{" "}
              {countLabel(data.longest, "calendar day")} in a row.
            </p>
            <div className="reviewActions">
              <button className="primary" disabled={!file} onClick={save}>
                <Download />
                Save image
              </button>
              {file && navigator.canShare?.({ files: [file] }) && (
                <button onClick={share}>
                  <Share2 />
                  Share
                </button>
              )}
            </div>
            <small>
              The image contains totals only. Your name and habits stay private.
            </small>
            <div role="status">{message}</div>
          </div>
        </div>
      ) : (
        <p>No check-ins in {year} yet.</p>
      )}
    </div>
  );
}
export function Reports({ habits, now }) {
  const [view, choose] = useState(null);
  const record = useMemo(() => history(habits, now), [habits, now]);
  return (
    <section className="panel review" aria-label="Personal insights">
      <div className="reviewInsight">
        <Sparkles />
        <div>
          <strong>Personal insights</strong>
          <p>
            {record.trends[0] || "Check in to start your personal history."}
          </p>
        </div>
      </div>
      <div className="reviewTabs">
        {["Personal records", "Year in review"].map((name, i) => (
          <button
            key={name}
            aria-expanded={view === i}
            onClick={() => choose(view === i ? null : i)}
          >
            {i ? <Sparkles /> : <Trophy />}
            {name}
          </button>
        ))}
      </div>
      {view === 0 &&
        (record.all ? (
          <>
            <Records record={record} habits={habits} now={now} />
            {record.trends.slice(1).map((text) => (
              <p key={text}>{text}</p>
            ))}
          </>
        ) : (
          <p>Your first check-in sets your first record.</p>
        ))}
      {view === 1 && <Wrapped record={record} now={now} />}
    </section>
  );
}
