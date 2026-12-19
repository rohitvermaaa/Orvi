import React, { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { CircleUserRound, Cloud, CloudOff, RefreshCw } from "lucide-react";
import { importGuest } from "./sync.mjs";
import "./account.css";
const config = import.meta.env.VITE_FIREBASE_CONFIG;
const native = Capacitor.isNativePlatform();
const hosted = /\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
export function Session({ App, initial }) {
  const [guest, remember] = useState(initial);
  const [client, setup] = useState(null);
  const [account, report] = useState({});
  const [message, notify] = useState("");
  const [busy, wait] = useState(false);
  const [ready, loaded] = useState(!config || native);
  useEffect(() => {
    if (!config || native) return;
    let active = true,
      connection;
    import("./cloud.js")
      .then(({ connect }) => {
        if (!active) return;
        connection = connect(JSON.parse(config), (next) => {
          report(next);
          loaded(true);
        });
        setup(connection);
      })
      .catch(() => {
        notify("Cloud connection unavailable. Reload to try again.");
        loaded(true);
      });
    return () => {
      active = false;
      connection?.dispose();
    };
  }, []);
  async function action(fn) {
    wait(true);
    notify("");
    try {
      await fn();
    } catch (e) {
      notify(
        e.code === "auth/popup-closed-by-user"
          ? "Sign-in canceled."
          : e.code === "auth/popup-blocked"
            ? "Allow pop-ups for Orvi and try again."
            : "Could not complete this action. Check your connection and try again.",
      );
    } finally {
      wait(false);
    }
  }
  const { user, failed, loading, pending, cached, data } = account;
  const logout = () => action(() => client.logout());
  if (!ready || failed || loading)
    return (
      <main className="gate panel">
        <h2>Orvi</h2>
        <p>
          {failed
            ? "Sync unavailable. Your account data could not be loaded."
            : cached
              ? "Connect to load your account."
              : "Opening your habits…"}
        </p>
        {user && (
          <>
            <button className="primary" onClick={() => location.reload()}>
              Retry
            </button>{" "}
            <button onClick={logout}>Sign out</button>
          </>
        )}
        <p>{message}</p>
      </main>
    );
  return (
    <App
      key={user?.uid || "guest"}
      initial={data || guest}
      account={account}
      remember={remember}
      profile={({ close, commit }) => {
        const merged = user && !guest.demo ? importGuest(data, guest) : null;
        const available = merged
          ? merged.habits.length - data.habits.length
          : 0;
        return (
          <div className="profile">
            <div className="avatar">
              {user ? <Cloud /> : <CircleUserRound />}
            </div>
            <h2>{user ? "Your account" : "Guest mode"}</h2>
            {user ? (
              <>
                <strong>{user.email}</strong>
                <p>
                  {pending
                    ? "Waiting to sync changes…"
                    : cached
                      ? "Offline · Changes will sync when connected."
                      : "Your habits and preferences are synced."}
                </p>
                {available > 0 && (
                  <>
                    <button
                      disabled={pending || cached}
                      className="primary wide"
                      onClick={() => commit(merged)}
                    >
                      Copy {available} guest habit{available === 1 ? "" : "s"}{" "}
                      to account
                    </button>
                    <small>
                      This device keeps its local copy. Existing account habits
                      stay unchanged.
                    </small>
                  </>
                )}
                <button
                  className="wide"
                  disabled={pending || busy}
                  onClick={logout}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <p>
                  Your habits stay in this browser or app. Sign in to sync your
                  habits across devices.
                </p>
                {client ? (
                  <button
                    disabled={busy}
                    className="primary wide"
                    onClick={() => action(() => client.login())}
                  >
                    {busy ? "Signing in…" : "Continue with Google"}
                  </button>
                ) : (
                  <small>
                    {native
                      ? "Google sign-in is available in the hosted web version once configured."
                      : !hosted
                        ? "Google sign-in will be available on the configured Orvi site."
                        : "Google sign-in is unavailable."}
                  </small>
                )}
                <button className="wide" onClick={close}>
                  Continue as guest
                </button>
              </>
            )}
            <Transfer data={data || guest} commit={commit} />
            {message && <p role="alert">{message}</p>}
          </div>
        );
      }}
    />
  );
}
export function AccountButton({ account, onClick }) {
  const Icon = !account.user
    ? CircleUserRound
    : account.pending
      ? RefreshCw
      : account.cached
        ? CloudOff
        : Cloud;
  return (
    <button
      className="appearance"
      aria-label="Account"
      title={account.user?.email || "Guest mode"}
      onClick={onClick}
    >
      <Icon />
    </button>
  );
}
function Transfer({ data, commit }) {
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ orvi: 1, habits: data.habits })], {
        type: "application/json",
      }),
    );
    link.download = "orvi-habits.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  const [note, setNote] = useState("");
  async function restore(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 5000000) throw Error();
      const backup = JSON.parse(await file.text());
      if (
        backup.orvi !== 1 ||
        !Array.isArray(backup.habits) ||
        backup.habits.length > 450
      )
        throw Error();
      const valid = (s) =>
        typeof s === "string" &&
        /^\d{4}-\d\d-\d\d$/.test(s) &&
        Number.isFinite(Date.parse(s));
      for (const h of backup.habits) {
        if (
          typeof h.id !== "string" ||
          !/^\d+$/.test(h.id) ||
          typeof h.name !== "string" ||
          h.name.length > 60 ||
          !Number.isInteger(h.icon) ||
          h.icon < 0 ||
          h.icon >= 24 ||
          !Number.isInteger(h.color) ||
          h.color < 0 ||
          h.color > 7 ||
          (h.tint && !/^#[a-f0-9]{6}$/i.test(h.tint)) ||
          (h.end && !valid(h.end)) ||
          !Array.isArray(h.log) ||
          !h.log.every(valid) ||
          !Array.isArray(h.rules) ||
          !h.rules.length ||
          !h.rules.every(
            (r) =>
              valid(r.from) &&
              ["days", "flex", "daily"].includes(r.mode) &&
              Array.isArray(r.days) &&
              Number.isInteger(r.count) &&
              r.count >= 1 &&
              r.count <= 7,
          )
        )
          throw Error();
      }
      const local = data.demo ? { ...data, demo: false, habits: [] } : data;
      const next = importGuest(local, backup);
      if (next.habits.length === local.habits.length)
        return setNote("No new habits to import.");
      commit(next);
    } catch {
      setNote("Choose a valid Orvi backup file.");
    }
  }
  return (
    <details>
      <summary>Transfer habits</summary>
      <p>
        Save a copy to move between browsers. Import adds missing habits only.
      </p>
      {!data.demo && <button onClick={download}>Download habits</button>}
      <label className="wide">
        Import Orvi file
        <input type="file" accept=".json" onChange={restore} />
      </label>
      <small>{note}</small>
    </details>
  );
}
