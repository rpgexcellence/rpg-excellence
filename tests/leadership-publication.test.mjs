import test from "node:test";
import assert from "node:assert/strict";
import { CONVERSATIONS_EDITIONS, CONVERSATIONS_STORE, LEADERSHIP_EDITIONS, leadershipPaidEdition, leadershipPaymentMetadata, getPurchasedLeadershipEdition } from "../lib/leadership-publication.mjs";
import { getPublication } from "../lib/publications.mjs";
import { scenarioProduct, scenarioTracks } from "../lib/scenario-training.mjs";

const userId = "10000000-0000-4000-8000-000000000001";
const otherId = "10000000-0000-4000-8000-000000000002";
const intentFor = edition => ({
  metadata: leadershipPaymentMetadata(edition, userId),
  status: "succeeded",
  currency: "gbp",
  amount_received: edition.unitAmount,
  latest_charge: { paid: true, amount_refunded: 0, refunded: false, disputed: false },
});

test("catalogue verifies edition prices, delivery files and account ownership", () => {
  assert.deepEqual(LEADERSHIP_EDITIONS.map(e => getPublication(e.code).unitAmount), [1499, 2999, 7999, 8999]);
  assert.deepEqual(LEADERSHIP_EDITIONS.map(e => e.files.length), [1, 3, 3, 4]);
  for (const edition of LEADERSHIP_EDITIONS) {
    const intent = intentFor(edition);
    assert.equal(leadershipPaidEdition(intent, userId), edition);
    assert.equal(leadershipPaidEdition(intent, otherId), null);
    assert.equal(leadershipPaidEdition({ ...intent, amount_received: 1 }, userId), null);
    assert.equal(leadershipPaidEdition({ ...intent, status: "processing" }, userId), null);
    assert.equal(leadershipPaidEdition({ ...intent, latest_charge: { ...intent.latest_charge, amount_refunded: 100 } }, userId), null);
    assert.deepEqual(scenarioTracks(intent, userId), edition.training ? ["lead"] : []);
  }
  assert.equal(scenarioProduct(LEADERSHIP_EDITIONS[2].code), null);
});

test("delivery resolves the highest owned tier and ignores a different account's receipt", async () => {
  const stripe = { checkout: { sessions: { retrieve: async () => ({
    client_reference_id: otherId, payment_status: "paid", payment_intent: intentFor(LEADERSHIP_EDITIONS[2]),
  }) } }, paymentIntents: { async *search() {
    yield intentFor(LEADERSHIP_EDITIONS[0]);
    yield intentFor(LEADERSHIP_EDITIONS[1]);
  } } };
  assert.equal(await getPurchasedLeadershipEdition(stripe, userId, "cs_test_example"), LEADERSHIP_EDITIONS[1]);
});

test("Difficult Conversations packages grant only the files and training purchased", async () => {
  assert.deepEqual(CONVERSATIONS_EDITIONS.map(edition => getPublication(edition.code).unitAmount), [1699, 3999, 5999]);
  assert.deepEqual(CONVERSATIONS_EDITIONS.map(edition => edition.files), [["conversations"], ["conversations"], ["conversations", "guide"]]);
  for (const edition of CONVERSATIONS_EDITIONS) {
    const intent = intentFor(edition);
    assert.equal(leadershipPaidEdition(intent, userId), edition);
    assert.equal(leadershipPaidEdition(intent, otherId), null);
    assert.deepEqual(scenarioTracks(intent, userId), edition.training ? ["lead"] : []);
    assert.deepEqual(scenarioTracks({ ...intent, latest_charge: { ...intent.latest_charge, disputed: true } }, userId), []);
    assert.equal(leadershipPaidEdition({ ...intent, metadata: { ...intent.metadata, publication_store: LEADERSHIP_EDITIONS[0].store } }, userId), null);
  }
  const stripe = { checkout: { sessions: { retrieve: async () => ({
    client_reference_id: userId, payment_status: "paid", payment_intent: intentFor(CONVERSATIONS_EDITIONS[1]),
  }) } }, paymentIntents: { async *search() {
    yield intentFor(LEADERSHIP_EDITIONS[2]);
    yield intentFor(CONVERSATIONS_EDITIONS[2]);
  } } };
  assert.equal(await getPurchasedLeadershipEdition(stripe, userId, "cs_test_example", CONVERSATIONS_STORE), CONVERSATIONS_EDITIONS[2]);
  assert.equal(await getPurchasedLeadershipEdition(stripe, userId, "cs_test_example"), LEADERSHIP_EDITIONS[2]);
});


test("Leadership Complete Bundle adds both books, the practitioner toolkit and Elevate Leadership", async () => {
  const complete = LEADERSHIP_EDITIONS.at(-1);
  assert.deepEqual(complete.files, ["guide", "conversations", "toolkit", "posters"]);
  assert.equal(getPublication(complete.code).unitAmount, 8999);
  assert.deepEqual(scenarioTracks(intentFor(complete), userId), ["lead"]);
  const stripe = { paymentIntents: { async *search() {
    yield intentFor(LEADERSHIP_EDITIONS[2]);
    yield intentFor(complete);
  } } };
  assert.equal(await getPurchasedLeadershipEdition(stripe, userId), complete);
});
