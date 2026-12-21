import Stripe from "stripe";
import { cookies } from "next/headers";
import { guestCookieName, validSessionId, verifyGuestCookie } from "./publication-guest-order.mjs";
import { basketProductsByCode } from "./publication-basket-catalogue.mjs";
import { retrieveGuestOrder } from "./publication-guest-service.mjs";

export async function authorizedGuestOrder(sessionId) {
  if (!validSessionId(sessionId)) return null;
  const store = await cookies();
  const cookie = store.get(guestCookieName(sessionId))?.value;
  if (!cookie) return null;
  const order = await retrieveGuestOrder(new Stripe(process.env.STRIPE_SECRET_KEY), sessionId);
  return order && verifyGuestCookie(order.session, cookie) ? order : null;
}
export function isGuestDownload(request) {
  return new URL(request.url).searchParams.get("guest") === "1";
}
export async function guestDownloadAuthorized(request, code) {
  if (!isGuestDownload(request) || !basketProductsByCode.has(code)) return false;
  try {
    const order = await authorizedGuestOrder(new URL(request.url).searchParams.get("session_id"));
    return Boolean(order?.items.some(item => item.code === code));
  } catch { return false; }
}
