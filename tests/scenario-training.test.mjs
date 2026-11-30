import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveScenarioTrainingTracks } from '../lib/scenario-training-access.mjs';
import { loadScenarioTracks, SCENARIO_PRODUCTS, scenarioProductPath, scenarioTracks } from '../lib/scenario-training.mjs';

const learner = '00000000-0000-4000-8000-000000000001';
const otherLearner = '00000000-0000-4000-8000-000000000002';
const sessionId = 'cs_test_Example';
const paid = (course, overrides = {}) => ({
  metadata: { learner_id: learner, purchase_type: 'scenario_training', course },
  status: 'succeeded',
  currency: 'gbp',
  amount_received: SCENARIO_PRODUCTS[course].pence,
  latest_charge: { paid: true, refunded: false, disputed: false },
  ...overrides,
});

test('individual and bundle payments unlock only the purchased pathways', () => {
  for (const [product, expected] of [
    ['elevate-leadership', ['lead']],
    ['internal-auditor-practice', ['audit']],
    ['workplace-hse-inspector', ['inspect']],
    ['assurance-academy-bundle', ['audit', 'inspect']],
  ]) assert.deepEqual(scenarioTracks(paid(product), learner), expected);
});

test('unpaid, underpaid, refunded, disputed and another account’s payments grant no access', () => {
  for (const overrides of [
    { status: 'processing' },
    { amount_received: 1 },
    { latest_charge: { paid: true, refunded: true } },
    { latest_charge: { paid: true, disputed: true } },
    { currency: 'usd' },
  ]) assert.deepEqual(scenarioTracks(paid('elevate-leadership', overrides), learner), []);
  assert.deepEqual(scenarioTracks(paid('elevate-leadership'), otherLearner), []);
});

test('a paid Checkout session opens the purchased training before search indexes it', async () => {
  const stripe = {
    checkout: { sessions: { retrieve: async id => {
      assert.equal(id, sessionId);
      return { client_reference_id: learner, payment_status: 'paid', payment_intent: paid('assurance-academy-bundle') };
    } } },
    paymentIntents: { search: () => assert.fail('search should not be needed') },
  };
  assert.deepEqual([...await loadScenarioTracks(stripe, learner, sessionId)], ['audit', 'inspect']);
});

test('returning learners recover their purchases without the Checkout link', async () => {
  const stripe = { paymentIntents: { search: async function* ({ query }) {
    assert.ok(query.includes(learner));
    yield paid('elevate-leadership');
    yield paid('internal-auditor-practice');
  } } };
  assert.deepEqual([...await loadScenarioTracks(stripe, learner)], ['lead', 'audit']);
});


test('both verified RPG owner accounts can open every pathway without a Stripe purchase', async () => {
  for (const email of ['r.pereszczako@sky.com', 'info@rpgexcellence.com']) {
    const user = { id: learner, email, email_confirmed_at: '2026-11-30T00:00:00Z' };
    const tracks = await resolveScenarioTrainingTracks(user, () => assert.fail('owner access must not call Stripe'));
    assert.deepEqual([...tracks], ['lead', 'audit', 'inspect']);
  }
});

test('unconfirmed owner addresses and regular learners still need a Stripe purchase', async () => {
  const stripe = { paymentIntents: { search: async function* () {} } };
  for (const user of [
    { id: learner, email: 'info@rpgexcellence.com' },
    { id: learner, email: 'learner@example.com', email_confirmed_at: '2026-11-30T00:00:00Z' },
  ]) {
    const tracks = await resolveScenarioTrainingTracks(user, () => stripe);
    assert.equal(tracks.size, 0);
  }
});


test('each course destination opens the selected player and the bundle opens the pathway chooser', () => {
  assert.equal(scenarioProductPath('elevate-leadership'), '/portal/scenario-training/play/lead');
  assert.equal(scenarioProductPath('internal-auditor-practice'), '/portal/scenario-training/play/audit');
  assert.equal(scenarioProductPath('workplace-hse-inspector'), '/portal/scenario-training/play/inspect');
  assert.equal(scenarioProductPath('assurance-academy-bundle'), '/portal/scenario-training');
  assert.equal(scenarioProductPath('unknown'), null);
});
