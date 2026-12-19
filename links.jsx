import React, { useEffect, useState } from "react";
import { Download, Share2, Copy } from "lucide-react";
import { Capacitor } from "@capacitor/core";

const url = "https://useorvi.web.app/";
const standalone = () =>
  Capacitor.isNativePlatform() ||
  navigator.standalone ||
  matchMedia("(display-mode: standalone)").matches;
let promptEvent;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptEvent = e;
});

export function AppLinks({ open }) {
  const [installed, setInstalled] = useState(standalone);
  useEffect(() => {
    const onInstall = () => {
      promptEvent = null;
      setInstalled(true);
    };
    window.addEventListener("appinstalled", onInstall);
    return () => window.removeEventListener("appinstalled", onInstall);
  }, []);
  async function install() {
    if (promptEvent) {
      const event = promptEvent;
      promptEvent = null;
      try {
        await event.prompt();
        const choice = await event.userChoice;
        if (choice.outcome === "accepted") return;
      } catch {}
    }
    open("install");
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Orvi",
          text: "Track your habits with Orvi",
          url,
        });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    open("share");
  }
  return (
    <div className="appLinks">
      {!installed && (
        <button onClick={install}>
          <Download /> Install Orvi
        </button>
      )}
      <button onClick={share}>
        <Share2 /> Share
      </button>
    </div>
  );
}

export function LinkPanel({ install }) {
  const [status, setStatus] = useState("");
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      document.querySelector("#orviLink").select();
      setStatus("Select Copy to share the link.");
    }
  }
  return (
    <div className="linkPanel">
      <h2>{install ? "Install Orvi" : "Share Orvi"}</h2>
      {install ? (
        <>
          <p>
            {ios
              ? "In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add."
              : android
                ? "Open Orvi in Chrome. Tap ⋮, then Add to Home screen and Install. If only Create shortcut appears, use that instead."
                : "In Chrome or Edge, look for Install in the address bar or browser menu. In Safari on Mac, choose File → Add to Dock."}
          </p>
          <p>
            If you opened Orvi inside another app, copy the link and open it in
            your browser.
          </p>
        </>
      ) : (
        <p>
          Send this link or let someone scan the QR code. Your habits stay
          private.
        </p>
      )}
      {!ios && !android && (
        <img
          width="174"
          height="174"
          src="/orvi-qr.png"
          alt="Scan to open Orvi on your phone"
        />
      )}
      <input
        id="orviLink"
        aria-label="Orvi link"
        value={url}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <button className="primary wide" onClick={copy}>
        <Copy />
        Copy link
      </button>
      <span role="status">{status}</span>
    </div>
  );
}
