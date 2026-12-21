import test from "node:test";
import assert from "node:assert/strict";
import { emptyBasket, restoreBasket, addBasketItem, removeBasketItems, reminderDue, REMINDER_DELAY_MS } from "../lib/publication-basket-state.mjs";
import { basketOrderMetadata, verifiedBasketItems } from "../lib/publication-basket-order.mjs";
import { basketCatalogue } from "../lib/publication-basket-catalogue.mjs";
import { isVerifiedPublicationPurchase } from "../lib/publications.mjs";
import { isPaidPublicationSession } from "../lib/quality-performance-publication.js";

test("guest basket persists across navigation, avoids duplicates and only reminds after three minutes", () => {
  const added = addBasketItem(emptyBasket(), "a", 1000);
  assert.strictEqual(addBasketItem(added, "a", 2000), added);
  const restored = restoreBasket(JSON.stringify(added), ["a","b"], 2000);
  assert.deepEqual(restored, added);
  assert.equal(reminderDue(restored, 1000 + REMINDER_DELAY_MS - 1), false);
  assert.equal(reminderDue(restored, 1000 + REMINDER_DELAY_MS), true);
  assert.equal(reminderDue({ ...restored, reminded: true }, 999999), false);
  const next = addBasketItem({ ...restored, reminded: true }, "b", 5000);
  assert.equal(reminderDue(next, 5000 + REMINDER_DELAY_MS - 1), false);
  assert.deepEqual(removeBasketItems(next, ["a"]).slugs, ["b"]);
  assert.deepEqual(removeBasketItems(next, ["a","b"]), emptyBasket());
  assert.deepEqual(restoreBasket("malformed", ["a"]), emptyBasket());
  assert.deepEqual(restoreBasket(JSON.stringify({ slugs: ["bad","a","a"], changedAt: 1000 }), ["a"], 2000).slugs, ["a"]);
});

test("catalogue supports all seventeen fixed-price publications, not edition-based titles", () => {
  assert.equal(basketCatalogue.length, 17);
  assert.equal(new Set(basketCatalogue.map(item => item.code)).size, 17);
  assert.equal(new Set(basketCatalogue.map(item => item.slug)).size, 17);
  assert.equal(basketCatalogue.find(item => item.slug === "iso-9001-2026-clause-4").amount, 499);
  assert.ok(basketCatalogue.every(item => Number.isInteger(item.amount) && item.amount > 0));
});

test("paid basket verifies only the authenticated owner and selected products, no unpaid or altered totals", () => {
  const items = [
    { code: "ISO9001-2026-CLAUSE-4", amount: 499 },
    { code: "QUALITY-PERFORMANCE-GUIDE", amount: 999 },
  ];
  const session = { mode: "payment", payment_status: "paid", currency: "gbp", amount_total: 1498, metadata: basketOrderMetadata(items, "alice") };
  assert.deepEqual(verifiedBasketItems(session, "alice"), items);
  assert.ok(isVerifiedPublicationPurchase(session, "alice", items[0].code));
  assert.ok(isPaidPublicationSession(session, { id: "alice" }));
  assert.equal(isVerifiedPublicationPurchase(session, "alice", "ISO9001-2026-CLAUSE-5"), false);
  for (const invalid of [
    { ...session, amount_total: 499 }, { ...session, payment_status: "unpaid" }, { ...session, currency: "usd" }, { ...session, mode: "subscription" },
    { ...session, metadata: { ...session.metadata, basket_item_1: session.metadata.basket_item_0 } },
    { ...session, metadata: { ...session.metadata, basket_item_1: "not-json" } },
  ]) assert.deepEqual(verifiedBasketItems(invalid, "alice"), []);
  assert.deepEqual(verifiedBasketItems(session, "bob"), []);
  assert.equal(isPaidPublicationSession(session, { id: "bob" }), false);
});

test("legacy single-publication purchase retains its original validation", () => {
  const session = { mode: "payment", payment_status: "paid", currency: "gbp", amount_total: 499, metadata: { purchase_type: "digital_publication", publication_code: "ISO9001-2026-CLAUSE-4", owner_id: "alice" } };
  assert.ok(isVerifiedPublicationPurchase(session, "alice", "ISO9001-2026-CLAUSE-4"));
  assert.equal(isVerifiedPublicationPurchase(session, "alice", "ISO9001-2026-CLAUSE-5"), false);
  assert.equal(isVerifiedPublicationPurchase({ ...session, amount_total: 1 }, "alice", "ISO9001-2026-CLAUSE-4"), false);
});
