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
  useEffect(() => {
    function syncGuest(e) {
      if (e.key !== "CapacitorStorage.orvi1" || !e.newValue) return;
      const next = JSON.parse(e.newValue);
      if (next.options?.resetId) remember(next);
    }
    window.addEventListener("storage", syncGuest);
    return () => window.removeEventListener("storage", syncGuest);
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
      key={
        (user?.uid || "guest") + ":" + ((data || guest).options?.resetId || "")
      }
      initial={data || guest}
      account={account}
      remember={remember}
      profile={({ close, commit, reset }) => {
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
            <Reset
              user={user}
              reset={reset}
              blocked={cached || pending || busy}
            />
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

function Reset({ user, reset, blocked }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!confirm)
    return (
      <button className="resetLink wide" onClick={() => setConfirm(true)}>
        Reset Orvi
      </button>
    );
  return (
    <div className="resetBox">
      <h3>Reset Orvi?</h3>
      <p>
        {user
          ? "This permanently clears habits, history, reminders, widgets and preferences for " +
            user.email +
            " on all synced devices. You stay signed in. Guest data stays separate."
          : "This permanently clears guest habits, history, reminders, widgets and preferences on this device. Signed-in accounts are unaffected."}{" "}
        This cannot be undone.
      </p>
      {blocked && <small>Connect and wait for syncing to finish first.</small>}
      {error && (
        <p role="alert">
          Reset could not be confirmed. Check your connection and try again.
        </p>
      )}
      <button
        className="primary wide"
        disabled={busy || blocked}
        onClick={async () => {
          setBusy(true);
          setError(false);
          try {
            await reset();
          } catch {
            setBusy(false);
            setError(true);
          }
        }}
      >
        {busy ? "Resetting…" : "Reset permanently"}
      </button>
      <button
        className="wide"
        disabled={busy}
        onClick={() => {
          setConfirm(false);
          setError(false);
        }}
      >
        Cancel
      </button>
    </div>
  );
}
