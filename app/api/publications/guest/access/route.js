import Stripe from "stripe";
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { retrieveGuestOrder } from "../../../../../lib/publication-guest-service.mjs";
import { verifyReceiptToken, guestCookieName, guestCookieOptions } from "../../../../../lib/publication-guest-order.mjs";
import { locales } from "../../../../../lib/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" };
const failure = () => NextResponse.json({ error:"This order link could not be verified. Please contact info@rpgexcellence.com if you need help with your purchase." }, { status:403, headers });

// Serve an isolated first-party exchange page: the private link token is in the URL fragment,
// not in server request URLs, referers, or the final order page. No analytics or other scripts.
export async function GET() {
  const nonce = randomBytes(18).toString("base64");
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Open your RPG Excellence order</title><style>body{margin:0;background:#eef3f8;color:#10253e;font:16px/1.6 Arial,sans-serif;display:grid;place-items:center;min-height:100vh}main{background:white;border:1px solid #d6e1ea;border-radius:16px;max-width:500px;margin:16px;padding:32px;box-shadow:0 12px 45px #10253e15}strong{color:#14507d}h1{font-size:26px;line-height:1.2}a{color:#174b87}</style></head><body><main><strong>RPG EXCELLENCE PUBLICATIONS</strong><h1>Opening your guest order</h1><p id="status" role="status">Verifying your private download link…</p><p><a href="/en/publications">Return to publications</a> · <a href="mailto:info@rpgexcellence.com">Contact support</a></p><noscript>JavaScript is required to securely open this link. Please enable it and reopen your original order email.</noscript></main><script nonce="${nonce}">(async()=>{const id=new URL(location.href).searchParams.get("session_id");const token=new URLSearchParams(location.hash.slice(1)).get("token");history.replaceState(null,"",location.pathname+location.search);try{const response=await fetch("/api/publications/guest/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId:id,token})});const data=await response.json();if(!response.ok||!data.url)throw new Error(data.error||"Unable to verify order.");location.replace(data.url);}catch{document.getElementById("status").textContent="This order link could not be verified. Reopen the link in your original purchase email or contact support.";}})();</script></body></html>`, { headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'" } });
}
export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const id = body?.sessionId, token = body?.token;
    if (!verifyReceiptToken(id, token)) return failure();
    const order = await retrieveGuestOrder(new Stripe(process.env.STRIPE_SECRET_KEY), id);
    if (!order) return failure();
    const locale = locales.includes(order.session.metadata.guest_locale) ? order.session.metadata.guest_locale : "en";
    const response = NextResponse.json({ url:"/" + locale + "/publications/guest-order?session_id=" + encodeURIComponent(id) }, { headers });
    response.cookies.set(guestCookieName(id), "e." + token, guestCookieOptions());
    return response;
  } catch { return failure(); }
}
