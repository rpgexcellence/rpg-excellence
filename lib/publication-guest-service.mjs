import { validSessionId, verifiedGuestBasketItems } from "./publication-guest-order.mjs";
import { basketProductsByCode } from "./publication-basket-catalogue.mjs";

export async function retrieveGuestOrder(stripe, id) {
  if (!validSessionId(id)) return null;
  const session = await stripe.checkout.sessions.retrieve(id, { expand: ["payment_intent.latest_charge"] });
  const items = verifiedGuestBasketItems(session);
  if (!items.length || !items.every(item => basketProductsByCode.has(item.code))) return null;
  return { session, items };
}
