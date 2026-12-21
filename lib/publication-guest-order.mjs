import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { basketOrderMetadata, verifiedPaidBasketSnapshot } from "./publication-basket-order.mjs";
import { GUEST_CONSENT_VERSION } from "./publication-guest-consent.mjs";

export const GUEST_PURCHASE_TYPE = "guest_publication_basket";
export const GUEST_COOKIE_AGE = 60 * 60 * 24 * 30;
export const validSessionId = value => typeof value === "string" && /^cs_(test|live)_[a-zA-Z0-9]{1,180}$/.test(value);
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const sha256 = value => createHash("sha256").update(value).digest("hex");

function matches(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const newGuestBrowserToken = () => randomBytes(32).toString("base64url");
export function guestOrderMetadata(items, { name, locale, browserToken, termsVersion, now = new Date() }) {
  const { owner_id, ...basket } = basketOrderMetadata(items, "");
  return { ...basket, purchase_type: GUEST_PURCHASE_TYPE, guest_name: name, guest_locale: locale,
    guest_browser_hash: sha256(browserToken), guest_consent: GUEST_CONSENT_VERSION,
    guest_consent_at: now.toISOString(), guest_terms_version: termsVersion };
}
export function verifiedGuestBasketItems(session) {
  const m = session?.metadata;
  if (!validSessionId(session?.id) || m?.purchase_type !== GUEST_PURCHASE_TYPE || m?.owner_id ||
      m?.guest_consent !== GUEST_CONSENT_VERSION || !m.guest_consent_at ||
      !/^[0-9a-f]{64}$/.test(m.guest_browser_hash || "")) return [];
  const items = verifiedPaidBasketSnapshot(session);
  if (!items.length || session.status !== "complete") return [];
  const intent = session.payment_intent;
  const charge = intent?.latest_charge;
  const total = session.amount_total;
  // Stripe retrieval expands the latest charge. Missing or inconsistent
  // payment evidence is never treated as an authorised purchase.
  if (!intent || typeof intent !== "object" || intent.status !== "succeeded" ||
      intent.currency !== "gbp" || intent.amount !== total || intent.amount_received !== total ||
      !charge || typeof charge !== "object" || charge.status !== "succeeded" ||
      charge.currency !== "gbp" || charge.paid !== true || charge.captured !== true ||
      charge.amount !== total || charge.amount_captured !== total ||
      charge.refunded !== false || charge.disputed !== false ||
      !Number.isSafeInteger(charge.amount_refunded) || charge.amount_refunded < 0 ||
      charge.amount_refunded >= total) return [];
  return items;
}
export function guestCookieName(sessionId) {
  if (!validSessionId(sessionId)) throw new Error("Invalid guest order reference");
  return "rpg_pub_guest_" + sha256(sessionId).slice(0, 24);
}
export function guestCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: GUEST_COOKIE_AGE };
}
function receiptSecret() {
  const secret = process.env.PUBLICATION_GUEST_ACCESS_SECRET || process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Guest access signing is unavailable");
  return secret;
}
export function guestReceiptToken(sessionId, secret = receiptSecret()) {
  if (!validSessionId(sessionId)) throw new Error("Invalid guest order reference");
  return createHmac("sha256", secret).update("rpg-publication-guest-receipt-v1:" + sessionId).digest("base64url");
}
export function verifyReceiptToken(sessionId, token, secret) {
  if (!validSessionId(sessionId) || typeof token !== "string" || !tokenPattern.test(token)) return false;
  return matches(guestReceiptToken(sessionId, secret), token);
}
export function verifyGuestCookie(session, value, secret) {
  if (!verifiedGuestBasketItems(session).length || typeof value !== "string") return false;
  const token = value.slice(2);
  if (!tokenPattern.test(token)) return false;
  if (value.startsWith("b.")) return matches(sha256(token), session.metadata.guest_browser_hash);
  if (value.startsWith("e.")) return verifyReceiptToken(session.id, token, secret);
  return false;
}
