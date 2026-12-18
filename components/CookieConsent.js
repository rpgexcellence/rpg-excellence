"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CONSENT_KEY, getConsent, makeConsent, disableAnalytics, readConsent, setStorageFailure } from "../lib/cookie-consent.mjs";

export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => {
      const current = getConsent();
      setChoice(current);
      if (!current) {
        setOpen(true);
      }
    };
    const openSettings = () => { sync(); setOpen(true); };
    const onStorage = (event) => { if (!event.key || event.key === CONSENT_KEY) sync(); };
    sync();
    window.addEventListener("rpg-cookie-settings-open", openSettings);
    window.addEventListener("rpg-cookie-change", sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    const timer = window.setInterval(sync, 60000);
    return () => {
      window.removeEventListener("rpg-cookie-settings-open", openSettings);
      window.removeEventListener("rpg-cookie-change", sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", sync);
      window.clearInterval(timer);
    };
  }, []);

  function save(analytics) {
    const record = makeConsent(analytics);
    // Withdrawal takes effect immediately, even if browser storage is unavailable.
    if (!analytics) disableAnalytics();
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
      if (readConsent(localStorage.getItem(CONSENT_KEY))?.analytics !== analytics) throw new Error("Preference not saved");
      setStorageFailure(false);
    } catch {
      setStorageFailure(true);
      setError("Your browser could not save this choice. Optional analytics are disabled on this page. Please clear this site's cookie storage or enable browser storage before choosing again.");
      disableAnalytics();
      try { localStorage.removeItem(CONSENT_KEY); } catch {}
      window.dispatchEvent(new Event("rpg-cookie-change"));
      return;
    }
    setChoice(record);
    setError("");
    setOpen(false);
    window.dispatchEvent(new Event("rpg-cookie-change"));
  }

  return (
    <>
      {open && (
        <div className="cookieBanner" role="dialog" aria-labelledby="rpg-cookie-title">
          <div>
            <strong id="rpg-cookie-title">Your privacy choices</strong>
            <p>We use essential storage for secure access, site functionality and your privacy choices.
              With your permission, Google Analytics measures use of selected public pages.
              It is optional. Microsoft Clarity session recording is currently paused.</p>
            <p>Choose essential only or enable analytics. You can withdraw consent at any time through Cookie settings.
              Changing your choice may refresh the current page.</p>
            {choice && <p aria-live="polite">Current choice: {choice.analytics ? "Analytics allowed" : "Essential only"}</p>}
            {error && <p role="alert">{error}</p>}
            <Link href="/en/cookies">Cookie policy</Link>{" · "}
            <Link href="/en/privacy">Privacy notice</Link>
          </div>
          <div className="cookieActions">
            <button type="button" className="button buttonGhost" onClick={() => save(false)}>Essential only</button>
            <button type="button" className="button buttonGhost" onClick={() => save(true)}>Accept analytics</button>
            {choice && <button type="button" className="button buttonGhost" onClick={() => setOpen(false)}>Close</button>}
          </div>
        </div>
      )}
      {!open && <button type="button" className="cookieSettings" onClick={() => setOpen(true)}>Cookie settings</button>}
    </>
  );
}
