"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_KEY, GA_ID, getConsent, publicAnalyticsPath, disableAnalytics, hasStorageFailure } from "../lib/cookie-consent.mjs";

let started = false;
let lastPath = "";
let lastDenied = false;

function sync() {
  const path = window.location.pathname;
  const consented = getConsent()?.analytics === true;
  const allowed = consented && publicAnalyticsPath(path);
  if (!allowed) {
    // Disable the existing tag before leaving the document. Unmounting a script
    // alone does not stop scripts which have already executed.
    disableAnalytics({ clearCookies: !consented && !lastDenied });
    lastDenied = !consented;
    if (started && !hasStorageFailure()) {
      started = false;
      window.location.reload();
    }
    return;
  }
  lastDenied = false;
  window["ga-disable-" + GA_ID] = false;
  if (!started) {
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied"
    });
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 15552000,
      cookie_update: false,
      page_location: window.location.origin + path,
      page_referrer: ""
    });
    const script = document.createElement("script");
    script.id = "rpg-ga-loader";
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(script);
  }
  if (lastPath !== path) {
    lastPath = path;
    // Do not send account identifiers, query strings, fragments or referrers.
    window.gtag("event", "page_view", { page_location: window.location.origin + path,
      page_path: path, page_referrer: "", page_title: document.title });
  }
}

export default function AnalyticsConsent() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    sync();
    const onStorage = (event) => { if (!event.key || event.key === CONSENT_KEY) sync(); };
    window.addEventListener("rpg-cookie-change", sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    window.addEventListener("pageshow", sync);
    const timer = window.setInterval(sync, 5000);
    return () => {
      window.removeEventListener("rpg-cookie-change", sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", sync);
      window.clearInterval(timer);
    };
  }, [pathname]);
  return null;
}
