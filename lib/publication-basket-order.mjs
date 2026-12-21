export const BASKET_PURCHASE_TYPE = "publication_basket";
export const MAX_BASKET_ITEMS = 20;

// Metadata is written only by the authenticated server checkout route, never by the browser.
export function basketOrderMetadata(items, ownerId) {
  return { purchase_type: BASKET_PURCHASE_TYPE, owner_id: ownerId, basket_count: String(items.length),
    ...Object.fromEntries(items.map((item, index) => [`basket_item_${index}`, JSON.stringify([item.code, item.amount])])) };
}
export function verifiedBasketItems(session, ownerId) {
  const metadata = session?.metadata;
  if (!ownerId || session?.mode !== "payment" || session.payment_status !== "paid" ||
      session.currency !== "gbp" || metadata?.purchase_type !== BASKET_PURCHASE_TYPE ||
      metadata.owner_id !== ownerId) return [];
  return verifiedPaidBasketSnapshot(session);
}

// Internal shared validation for independent registered and guest purchase policies.
export function verifiedPaidBasketSnapshot(session) {
  if (session?.mode !== "payment" || session.payment_status !== "paid" || session.currency !== "gbp") return [];
  const metadata = session.metadata || {};
  const count = Number(metadata.basket_count);
  if (!Number.isInteger(count) || count < 1 || count > MAX_BASKET_ITEMS) return [];
  const items = [];
  try {
    for (let i = 0; i < count; i++) {
      const tuple = JSON.parse(metadata[`basket_item_${i}`]);
      if (!Array.isArray(tuple) || tuple.length !== 2) return [];
      const [code, amount] = tuple;
      if (typeof code !== "string" || !/^[A-Z0-9-]{1,100}$/.test(code) ||
          !Number.isSafeInteger(amount) || amount <= 0 || items.some(item => item.code === code)) return [];
      items.push({ code, amount });
    }
  } catch { return []; }
  return items.reduce((total, item) => total + item.amount, 0) === session.amount_total ? items : [];
}
