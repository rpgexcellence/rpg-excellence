import { guestReceiptToken } from "./publication-guest-order.mjs";
import { GUEST_CONSENT_TEXT, guestContact, GUEST_CONSENT_VERSION } from "./publication-guest-consent.mjs";
import { retrieveGuestOrder } from "./publication-guest-service.mjs";
import { basketProductsByCode } from "./publication-basket-catalogue.mjs";
import { locales } from "./i18n.js";

const escapeHtml = value => String(value || "").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[ch]);
const money = amount => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount/100);

// Fetch the current Stripe record on each attempt, so webhook retries and checkout-return
// retries use the same payment, email destination and durable delivery marker.
export async function sendGuestPublicationReceipt(stripe, sessionId, { send = fetch } = {}) {
  const order = await retrieveGuestOrder(stripe, sessionId);
  if (!order) throw new Error("Guest order is not verified.");
  const { session, items } = order;
  if (session.metadata.guest_receipt_sent_at) return { sent: true };
  if (!process.env.RESEND_API_KEY) throw new Error("Receipt email unavailable.");
  const contact = guestContact({ name: session.metadata.guest_name, email: session.customer_details?.email || session.customer_email,
    immediateSupply: true, consentVersion: GUEST_CONSENT_VERSION });
  if (!contact) throw new Error("Receipt email address unavailable.");
  const locale = locales.includes(session.metadata.guest_locale) ? session.metadata.guest_locale : "en";
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.rpgexcellence.com").replace(/\/$/,"");
  const url = new URL("/api/publications/guest/access", origin);
  url.searchParams.set("session_id", session.id);
  url.hash = "token=" + guestReceiptToken(session.id);
  const rows = items.map(item => ({ title: basketProductsByCode.get(item.code).title, amount: item.amount }));
  const lines = rows.map(item => `${item.title} — ${money(item.amount)}`);
  const termsVersion = session.metadata.guest_terms_version || "recorded at checkout";
  const consent = `At checkout you confirmed: "${GUEST_CONSENT_TEXT}"`;
  const support = "RPG EXCELLENCE LTD · 71–75 Shelton Street, Covent Garden, London, United Kingdom, WC2H 9JQ · Company no. 17564662 · info@rpgexcellence.com";
  const text = `Hello ${contact.name},\n\nThank you for your purchase. Your payment is confirmed.\n\n${lines.join("\n")}\nTotal paid: ${money(session.amount_total)}\nOrder reference: ${session.id}\n\nAccess your digital publications without an account: ${url}\nKeep this private link safe; anyone holding it can access this order.\n\n${consent}\nTerms version: ${termsVersion}. Terms: ${origin}/${locale}/terms (Schedule C includes consumer rights and cancellation). Privacy: ${origin}/${locale}/privacy.\nYour files are digital downloads (PDF and, where listed, editable Excel workbooks and printable posters). Use compatible PDF or spreadsheet software.\n\n${support}`;
  const html = `<div style="font-family:Arial,sans-serif;background:#f3f6f9;padding:24px;color:#10253e"><div style="max-width:620px;background:white;margin:auto;border-radius:12px;overflow:hidden;border:1px solid #d6e1ea"><div style="padding:24px;background:#10253e;color:#fff"><strong>RPG Excellence Publications</strong><h1 style="margin:12px 0 0;font-size:24px">Thank you for your purchase</h1></div><div style="padding:24px"><p>Hello ${escapeHtml(contact.name)},</p><p>Your payment is confirmed. No account is needed to access the files in this order.</p><ul>${rows.map(item => `<li>${escapeHtml(item.title)} — ${money(item.amount)}</li>`).join("")}</ul><p><strong>Total paid: ${money(session.amount_total)}</strong></p><p><small>Order reference: ${escapeHtml(session.id)}</small></p><p style="margin:24px 0"><a href="${escapeHtml(url.toString())}" style="display:inline-block;background:#f9d94a;color:#10253e;padding:13px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Access your downloads</a></p><p>Keep this private link safe; anyone holding it can access this order.</p><hr style="border:0;border-top:1px solid #d6e1ea"><p>${escapeHtml(consent)}</p><p>Terms version: ${escapeHtml(termsVersion)}. <a href="${escapeHtml(origin + "/" + locale + "/terms")}">Terms and consumer rights (Schedule C)</a> · <a href="${escapeHtml(origin + "/" + locale + "/privacy")}">Privacy notice</a>.</p><p>Digital downloads require compatible PDF or spreadsheet software for the relevant files.</p><p style="font-size:12px;color:#536c82">${escapeHtml(support)}</p></div></div></div>`;
  const response = await send("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "rpg-guest-receipt/" + session.id },
    body: JSON.stringify({ from: process.env.RPG_ACCESS_EMAIL_FROM || "RPG Excellence <enquiries@rpgexcellence.com>", to: [contact.email], subject: "Your RPG Excellence publications — order confirmation", text, html }),
  });
  if (!response.ok) throw new Error("Receipt email provider returned " + response.status);
  await stripe.checkout.sessions.update(session.id, { metadata: { guest_receipt_sent_at: new Date().toISOString() } });
  return { sent: true };
}
