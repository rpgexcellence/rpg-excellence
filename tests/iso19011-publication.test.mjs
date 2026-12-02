import assert from "node:assert/strict";
import test from "node:test";
import { ISO19011_CODE, hasIso19011ComplimentaryAccess } from "../lib/iso19011-publication.mjs";
import { getPublication, isVerifiedPublicationPurchase } from "../lib/publications.mjs";

test("only the two confirmed publication accounts have complimentary access", () => {
  const user = { id: "owner", email_confirmed_at: "2026-12-02" };
  assert.equal(hasIso19011ComplimentaryAccess({ ...user, email: "R.PerESZCZAKO@sky.com" }), true);
  assert.equal(hasIso19011ComplimentaryAccess({ ...user, email: "info@rpgexcellence.com" }), true);
  assert.equal(hasIso19011ComplimentaryAccess({ ...user, email: "r,pereszczako@sky.com" }), false);
  assert.equal(hasIso19011ComplimentaryAccess({ ...user, email: "another@rpgexcellence.com" }), false);
  assert.equal(hasIso19011ComplimentaryAccess({ ...user, email: "info@rpgexcellence.com", email_confirmed_at: null }), false);
  assert.equal(hasIso19011ComplimentaryAccess(null), false);
});

test("the product requires a paid £24.99 checkout for the same publication and account", () => {
  const product = getPublication(ISO19011_CODE);
  assert.equal(product.unitAmount, 2499);
  assert.equal(product.slug, "decoding-iso-19011-2026");
  const session = {
    payment_status: "paid",
    mode: "payment",
    amount_total: product.unitAmount,
    currency: "gbp",
    metadata: { purchase_type: "digital_publication", publication_code: ISO19011_CODE, owner_id: "buyer" },
  };
  assert.equal(isVerifiedPublicationPurchase(session, "buyer", ISO19011_CODE), true);
  assert.equal(isVerifiedPublicationPurchase(session, "another-buyer", ISO19011_CODE), false);
  assert.equal(isVerifiedPublicationPurchase({ ...session, payment_status: "unpaid" }, "buyer", ISO19011_CODE), false);
  assert.equal(isVerifiedPublicationPurchase({ ...session, amount_total: 1999 }, "buyer", ISO19011_CODE), false);
  assert.equal(isVerifiedPublicationPurchase({ ...session, metadata: { ...session.metadata, publication_code: "ISO14001-2026-GUIDE" } }, "buyer", ISO19011_CODE), false);
});
