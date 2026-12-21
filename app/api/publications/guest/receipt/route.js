import Stripe from "stripe";
import { authorizedGuestOrder } from "../../../../../lib/publication-guest-access";
import { sendGuestPublicationReceipt } from "../../../../../lib/publication-guest-email.mjs";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const order = await authorizedGuestOrder(body?.sessionId);
    if (!order) return Response.json({ error: "Guest order could not be verified." }, { status: 403, headers });
    await sendGuestPublicationReceipt(new Stripe(process.env.STRIPE_SECRET_KEY), order.session.id);
    return Response.json({ sent: true }, { headers });
  } catch {
    return Response.json({ error: "We could not confirm email delivery yet. You can still access your files on this page." }, { status: 503, headers });
  }
}
