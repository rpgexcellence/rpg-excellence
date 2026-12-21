import Stripe from "stripe";
import { NextResponse } from "next/server";
import { guestContact } from "../../../../../lib/publication-guest-consent.mjs";
import { guestOrderMetadata, guestCookieName, guestCookieOptions } from "../../../../../lib/publication-guest-order.mjs";
import terms from "../../../../../lib/termsContent.json";
import { createClient } from "../../../../../lib/supabase/server";
import { createAdminClient } from "../../../../../lib/supabase/admin";
import { isFirstPartyCheckout, readCheckoutBody, validCheckoutAttempt, checkoutSecurityKeys, admitGuestCheckout } from "../../../../../lib/publication-checkout-security.mjs";
import { basketProductsBySlug, basketProductsByCode } from "../../../../../lib/publication-basket-catalogue.mjs";
import { basketOrderMetadata, MAX_BASKET_ITEMS, verifiedBasketItems } from "../../../../../lib/publication-basket-order.mjs";
import { isVerifiedPublicationPurchase } from "../../../../../lib/publications.mjs";
import { isPaidPublicationSession, publication as qualityPerformance } from "../../../../../lib/quality-performance-publication.js";
import { locales } from "../../../../../lib/i18n";
import { isPlatformOwner } from "../../../../../lib/portal-admin-access";
import { EIGHT_D_CODE } from "../../../../../lib/eight-d-publication.mjs";
import { GLOBAL_ISO9001_CODE } from "../../../../../lib/global-iso9001-publication.mjs";
import { ISO19011_CODE, hasIso19011ComplimentaryAccess } from "../../../../../lib/iso19011-publication.mjs";
import { ISO45001_CODE } from "../../../../../lib/iso45001-publication.mjs";
import { ISO14001_CODE } from "../../../../../lib/iso14001-publication.mjs";
import { eightDFilesAreReady } from "../../../../../lib/eight-d-publication-storage";
import { globalIso9001FilesAreReady } from "../../../../../lib/global-iso9001-publication-storage";
import { iso19011FileIsReady } from "../../../../../lib/iso19011-publication-storage";
import { iso45001BundleIsReady } from "../../../../../lib/iso45001-publication-storage";
import { iso14001BundleIsReady } from "../../../../../lib/iso14001-publication-storage";
import { iso17025BundleIsReady } from "../../../../../lib/iso17025-publication-storage";

export const runtime = "nodejs";
const failure = (error, status, extraHeaders = {}) => Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store", ...extraHeaders } });
const availabilityChecks = new Map([
  [EIGHT_D_CODE, eightDFilesAreReady],
  [GLOBAL_ISO9001_CODE, globalIso9001FilesAreReady],
  [ISO19011_CODE, iso19011FileIsReady],
  [ISO45001_CODE, iso45001BundleIsReady],
  [ISO14001_CODE, iso14001BundleIsReady],
]);

export async function POST(request) {
  try {
    if (!isFirstPartyCheckout(request)) return failure("Checkout requests must originate from RPG Excellence.", 403);
    const body = await readCheckoutBody(request);
    if (!Array.isArray(body?.slugs) || !body.slugs.length || body.slugs.length > MAX_BASKET_ITEMS ||
        body.slugs.some(slug => typeof slug !== "string" || !basketProductsBySlug.has(slug)) ||
        new Set(body.slugs).size !== body.slugs.length) return failure("Your basket contains invalid publications. Please review your selections.", 400);
    const locale = locales.includes(body.locale) ? body.locale : "en";
    const guest = body.checkoutMode === "guest";
    const contact = guest ? guestContact(body) : null;
    if (guest && !validCheckoutAttempt(body.checkoutAttempt)) return failure("Please refresh the publications page and try again.", 400);
    if (guest && !contact) return failure("Enter your name, a valid email address and confirm immediate digital delivery.", 400);
    if (guest && (!process.env.RESEND_API_KEY || !process.env.STRIPE_SECRET_KEY)) return failure("Guest checkout is temporarily unavailable. Please try again later or sign in.", 503);
    const items = body.slugs.map(slug => basketProductsBySlug.get(slug));
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (!guest && (error || !user?.id)) return failure("Choose guest checkout or sign in to continue.", 401);
    if (guest && error && !["AuthSessionMissingError", "AuthInvalidJwtError"].includes(error.name) && ![401,403].includes(error.status)) return failure("Unable to verify checkout availability. Please try again.", 503);
    // Complimentary access remains available from individual product pages; never charge owners for it.
    if (isPlatformOwner(user) || (hasIso19011ComplimentaryAccess(user) && items.some(item => item.code === ISO19011_CODE))) {
      return failure("Your account has complimentary publication access. Open the relevant publication page to access it, or remove it from your basket.", 409);
    }
    const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.rpgexcellence.com").replace(/\/$/, "");
    let admission = null;
    if (guest) {
      const keys = checkoutSecurityKeys(request, { attempt:body.checkoutAttempt, contact,
        checkoutParameters:[origin, locale, items.map(item => [item.code,item.amount,item.name,item.description]), terms.version, body.consentVersion] });
      admission = await admitGuestCheckout(createAdminClient(), keys);
      if (!admission.allowed) return failure("Too many checkout attempts. Please wait a few minutes and try again.", 429, { "Retry-After": String(admission.retryAfter) });
    }
    const results = await Promise.all(items.map(async item => {
      const check = availabilityChecks.get(item.code);
      return check && !(await check()) ? item.title : null;
    }));
    const unavailable = results.filter(Boolean);
    if (unavailable.length) return failure(`Temporarily unavailable: ${unavailable.join(", ")}. Please remove unavailable titles or try again later.`, 503);
    const iso17025Enhanced = items.some(item => item.code === "ISO17025-2017-GUIDE") && await iso17025BundleIsReady();
    const parameters = {
      mode: "payment",
      customer_email: guest ? contact.email : user.email || undefined,
      ...(guest ? {} : { client_reference_id: user.id }),
      billing_address_collection: "auto",
      success_url: origin + "/" + locale + "/publications/" + (guest ? "guest-order" : "basket-success") + "?session_id={CHECKOUT_SESSION_ID}",
      cancel_url: origin + "/" + locale + "/publications?basket=open&checkout=cancelled",
      line_items: items.map(item => ({
        quantity: 1,
        price_data: { currency: "gbp", unit_amount: item.amount, product_data: {
          name: item.name,
          description: item.code === "ISO17025-2017-GUIDE" && iso17025Enhanced ? "Revision 2.1: 52-page handbook PDF, editable Excel practitioner toolkit and ten printable A3 workshop posters." : item.description,
        } },
      })),
    };
    const browserToken = admission?.browserToken;
    const metadata = guest ? guestOrderMetadata(items, { name:contact.name, locale, browserToken, termsVersion:terms.version, now:admission.now }) : basketOrderMetadata(items,user.id);
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = guest
      ? await stripe.checkout.sessions.create({ ...parameters, metadata }, { idempotencyKey:admission.idempotencyKey })
      : await stripe.checkout.sessions.create({ ...parameters, metadata });
    if (!session.url) return failure("Checkout is temporarily unavailable. Please try again.", 503);
    const response = NextResponse.json({ url: session.url }, { headers: { "Cache-Control": "private, no-store" } });
    if (guest) response.cookies.set(guestCookieName(session.id), "b." + browserToken, guestCookieOptions());
    return response;
  } catch (error) {
    console.error("Publication basket checkout failed:", error?.type || error?.name || "unknown", error?.code || "");
    return failure("Checkout is temporarily unavailable. Please try again.", 503);
  }
}

// A prior direct product purchase or basket purchase can remove only verified items
// from this browser's basket. No customer or Stripe details are returned.
export async function GET(request) {
  const headers = { "Cache-Control": "private, no-store" };
  const none = () => Response.json({ slugs: [] }, { headers });
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) return none();
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) return none();
    const session = await new Stripe(process.env.STRIPE_SECRET_KEY).checkout.sessions.retrieve(sessionId);
    let codes = verifiedBasketItems(session, user.id).map(item => item.code);
    if (!codes.length && session.metadata?.purchase_type === "digital_publication") {
      const code = session.metadata.publication_code;
      if (code === qualityPerformance.code ? isPaidPublicationSession(session, user) : isVerifiedPublicationPurchase(session, user.id, code)) codes = [code];
    }
    return Response.json({ slugs: codes.map(code => basketProductsByCode.get(code)?.slug).filter(Boolean) }, { headers });
  } catch { return none(); }
}
