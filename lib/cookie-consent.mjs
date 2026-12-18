export const CONSENT_KEY = "rpg-cookie-consent";
export const CONSENT_VERSION = 2;
export const CONSENT_LIFETIME = 180 * 24 * 60 * 60 * 1000;
export const GA_ID = "G-CH329M3KX6";

export function readConsent(raw, now = Date.now()) {
  try {
    const record = JSON.parse(raw);
    if (record?.version !== CONSENT_VERSION || record.essential !== true ||
        typeof record.analytics !== "boolean" ||
        !Number.isFinite(record.decidedAt) || !Number.isFinite(record.expiresAt) ||
        record.decidedAt > now || record.expiresAt !== record.decidedAt + CONSENT_LIFETIME ||
        record.expiresAt <= now) return null;
    return record;
  } catch {
    return null;
  }
}
export function makeConsent(analytics, now = Date.now()) {
  return { version: CONSENT_VERSION, essential: true, analytics: analytics === true,
    decidedAt: now, expiresAt: now + CONSENT_LIFETIME };
}
let blockedForDocument = false;
export function setStorageFailure(blocked) { blockedForDocument = blocked; }
export function hasStorageFailure() { return blockedForDocument; }
export function getConsent() {
  if (blockedForDocument) return null;
  try { return readConsent(window.localStorage.getItem(CONSENT_KEY)); }
  catch { return null; }
}

// Restrict measurement to reviewed, non-record-specific public marketing routes.
const PUBLIC = new Set(["", "about", "ai-assurance", "ai-tools", "as9100-hub", "as9100",
  "business-continuity", "capa-8d", "consultancy", "cookies", "how-it-works", "hs-hub",
  "industries", "information-security", "insights", "internal-audit-training", "internal-audit",
  "iso-14001", "iso-17025", "iso-19011", "iso-22301", "iso-27001-readiness-software", "iso-27001",
  "iso-45001", "iso-9001-2015", "iso-9001", "partners", "pricing", "privacy",
  "publications", "rca-8d-training", "security-and-trust", "terms"]);
export function publicAnalyticsPath(path) {
  const match = typeof path === "string" && path.match(/^\/(?:en|fr|pl|es|it)(?:\/([a-z0-9-]+))?\/?$/);
  return Boolean(match && PUBLIC.has(match[1] || ""));
}
export function analyticsAllowed(raw, path, now = Date.now()) {
  return readConsent(raw, now)?.analytics === true && publicAnalyticsPath(path);
}
export function optionalCookieNames(cookieHeader) {
  return String(cookieHeader || "").split(";").map(item => item.trim().split("=")[0])
    .filter(name => /^_ga(?:$|_)|^_gid$|^_gat(?:$|_)|^_clck$|^_clsk$/.test(name));
}
export function clearOptionalCookies(doc = document, hostname = window.location.hostname) {
  const domains = new Set(["", hostname]);
  if (hostname === "rpgexcellence.com" || hostname.endsWith(".rpgexcellence.com")) {
    domains.add("rpgexcellence.com"); domains.add(".rpgexcellence.com");
  }
  for (const name of optionalCookieNames(doc.cookie)) {
    for (const domain of domains) {
      doc.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax" +
        (domain ? "; Domain=" + domain : "");
    }
  }
}
export function disableAnalytics({ clearCookies = true } = {}) {
  if (typeof window === "undefined") return;
  window["ga-disable-" + GA_ID] = true;
  // The legacy Clarity tag must not continue after this release.
  if (typeof window.clarity === "function") {
    try { window.clarity("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" }); } catch {}
  }
  if (clearCookies) { try { clearOptionalCookies(); } catch {} }
}
