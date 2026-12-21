import { createHmac } from "node:crypto";
import { isIP } from "node:net";

const MAX_BODY_BYTES = 16 * 1024;
const ATTEMPT_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const validCheckoutAttempt = value => typeof value === "string" && ATTEMPT_PATTERN.test(value);

function trustedOrigins() {
  const origins = new Set(["https://www.rpgexcellence.com", "https://rpgexcellence.com"]);
  for (const candidate of [process.env.NEXT_PUBLIC_SITE_URL, process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL]) {
    if (!candidate) continue;
    try { origins.add(new URL(candidate).origin); } catch {}
  }
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return origins;
}

// A public purchase does not need an account, but it must originate on an
// approved first-party browser origin. No incoming Host header is trusted.
export function isFirstPartyCheckout(request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  return Boolean(origin && trustedOrigins().has(origin) && site !== "cross-site" &&
    /^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || ""));
}
export async function readCheckoutBody(request) {
  const declared = Number(request.headers.get("content-length"));
  if (declared > MAX_BODY_BYTES) return null;
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) { await reader.cancel(); return null; }
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return null; }
  finally { reader.releaseLock(); }
}

function digest(scope, value, encoding = "hex") {
  const secret = process.env.PUBLICATION_GUEST_ACCESS_SECRET || process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Checkout security unavailable");
  return createHmac("sha256", secret).update("rpg-publication-checkout-v1:" + scope + ":" + value).digest(encoding);
}
function sourceIp(request) {
  // Vercel supplies and overwrites the forwarded client address. Do not use
  // arbitrary client-controlled Forwarded/X-Real-IP headers as a fallback.
  const value = request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-forwarded-for") || "";
  const ip = value.trim();
  return isIP(ip) ? ip : "unknown";
}
export function checkoutSecurityKeys(request, { attempt, contact, checkoutParameters }) {
  if (!validCheckoutAttempt(attempt)) throw new Error("Invalid checkout attempt");
  // A browser-generated random ID identifies a single logical attempt. Bind it
  // to all server-authoritative checkout parameters so changed orders cannot
  // reuse the same Stripe idempotency key.
  return {
    ipKey: digest("ip", sourceIp(request)),
    emailKey: digest("email", contact.email.toLowerCase()),
    attemptKey: digest("attempt", JSON.stringify([attempt.toLowerCase(), contact.name, contact.email, checkoutParameters])),
  };
}
export async function admitGuestCheckout(admin, keys) {
  const {data,error} = await admin.rpc("rpg_admit_publication_checkout", {
    p_ip_key: keys.ipKey, p_email_key: keys.emailKey, p_attempt_key: keys.attemptKey,
  });
  const result = Array.isArray(data) ? data[0] : null;
  if (error || typeof result?.allowed !== "boolean") throw new Error("Checkout admission unavailable");
  if (!result.allowed) return { allowed: false, retryAfter: Math.max(1, Math.min(600, Number(result.retry_after) || 600)) };
  const now = new Date(result.issued_at);
  if (!result.issued_at || Number.isNaN(now.valueOf())) throw new Error("Checkout admission timestamp unavailable");
  const seed = keys.attemptKey + ":" + now.toISOString();
  return {
    allowed: true, now,
    browserToken: digest("browser", seed, "base64url"),
    idempotencyKey: "rpg-pub-guest-v1-" + digest("stripe", seed),
  };
}
