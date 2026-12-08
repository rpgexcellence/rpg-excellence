import { getLeadershipEdition, leadershipPaidEdition } from "./leadership-publication.mjs";

export const SCENARIO_PRODUCTS = {
  'elevate-leadership': { name: 'Elevate Leadership', pence: 4900, tracks: ['lead'] },
  'internal-auditor-practice': { name: 'Internal Auditor Practice', pence: 7900, tracks: ['audit'] },
  'workplace-hse-inspector': { name: 'Workplace HSE Inspector Practice', pence: 7900, tracks: ['inspect'] },
  'assurance-academy-bundle': { name: 'Assurance Academy bundle', pence: 12900, tracks: ['audit', 'inspect'] },
};

export const SCENARIO_PURCHASE = 'scenario_training';

export function scenarioProduct(code) {
  return Object.hasOwn(SCENARIO_PRODUCTS, code) ? SCENARIO_PRODUCTS[code] : null;
}

export function scenarioTracks(intent, learner) {
  const { metadata, latest_charge: charge } = intent ?? {};
  if (getLeadershipEdition(metadata?.course)?.training) {
    return leadershipPaidEdition(intent, learner)?.training ? ['lead'] : [];
  }
  const product = scenarioProduct(metadata?.course);
  if (!product || metadata.purchase_type !== SCENARIO_PURCHASE || metadata.learner_id !== learner ||
      intent.status !== 'succeeded' || intent.currency !== 'gbp' || !Number.isInteger(intent.amount_received) || intent.amount_received < product.pence ||
      !charge || typeof charge !== 'object' || !charge.paid || charge.refunded || charge.disputed) return [];
  return product.tracks;
}

export async function loadScenarioTracks(stripe, learner, sessionId) {
  const tracks = new Set();
  if (sessionId && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['payment_intent.latest_charge'],
      });
      if (session.client_reference_id === learner && session.payment_status === 'paid') {
        for (const track of scenarioTracks(session.payment_intent, learner)) tracks.add(track);
      }
    } catch (error) {
      if (error.code !== 'resource_missing') throw error;
    }
    // Use the payment just completed while Stripe's search index catches up.
    if (tracks.size) return tracks;
  }

  if (!/^[a-f0-9-]{36}$/i.test(learner)) return tracks;
  const payments = stripe.paymentIntents.search({
    query: `status:'succeeded' AND metadata['purchase_type']:'${SCENARIO_PURCHASE}' AND metadata['learner_id']:'${learner}'`,
    expand: ['data.latest_charge'],
    limit: 100,
  });
  for await (const intent of payments) {
    for (const track of scenarioTracks(intent, learner)) tracks.add(track);
    if (tracks.size === 3) break;
  }
  return tracks;
}

export const SCENARIO_TRACK_NAMES = {
  lead: SCENARIO_PRODUCTS['elevate-leadership'].name,
  audit: SCENARIO_PRODUCTS['internal-auditor-practice'].name,
  inspect: SCENARIO_PRODUCTS['workplace-hse-inspector'].name,
};

export function scenarioLoginPath(next) {
  return '/portal/login?' + new URLSearchParams({ next }).toString();
}

export function scenarioSessionQuery(sessionId) {
  return typeof sessionId === 'string' && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)
    ? '?' + new URLSearchParams({ session_id: sessionId }).toString() : '';
}


export function scenarioProductPath(code) {
  const product = scenarioProduct(code);
  if (!product) return null;
  return product.tracks.length === 1
    ? '/portal/scenario-training/play/' + product.tracks[0]
    : '/portal/scenario-training';
}
