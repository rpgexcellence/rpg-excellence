import assert from 'node:assert/strict';
import test from 'node:test';
import {buildPublicationStrategy, inspectPublicationDocument} from '../lib/publication-marketing-strategy.mjs';
import {catalogue, publicationFor} from '../lib/publication-discovery.mjs';

const publication = publicationFor(catalogue.find(row => row[0] === 'decoding-quality-performance'));
const intro = {publication, buyer: 0, website: {state: 'available'}};

test('builds a buyer-specific test plan without turning unavailable metrics into zero', () => {
  const plan = buildPublicationStrategy({...intro, remote: {
    search: {state: 'not_connected'}, analytics: {state: 'limited'}, stripe: {state: 'unavailable'},
  }});
  assert.equal(plan.channel, 'LinkedIn');
  assert.equal(plan.metrics.purchases, null);
  assert.equal(plan.metrics.impressions, null);
  assert.match(plan.hook, /quality KPI/);
  assert.equal(plan.actions.length, 3);
});

test('uses confirmed Google search figures and the actual query in the first action', () => {
  const plan = buildPublicationStrategy({...intro, remote: {
    search: {state: 'available', impressions: 400, clicks: 2, queries: [{term: 'management review guide', impressions: 250}]},
  }});
  assert.equal(plan.channel, 'Google organic search');
  assert.match(plan.actions[0].detail, /management review guide/);
});

test('uses actual paid checkouts and traffic to direct attention to the purchase path', () => {
  const plan = buildPublicationStrategy({...intro, remote: {
    analytics: {state: 'available', sessions: 41}, stripe: {state: 'available', orders: 0},
  }});
  assert.equal(plan.channel, 'RPG book page and checkout');
  assert.equal(plan.metrics.purchases, 0);
});

test('keeps saved Amazon results on their own dates and prioritises a verified robots block', () => {
  const saved = {orders: '5', from: '2026-09-01', to: '2026-09-17'};
  const plan = buildPublicationStrategy({...intro, saved});
  assert.equal(plan.channel, 'Amazon UK');
  assert.deepEqual(plan.manualPeriod, {from: saved.from, to: saved.to});
  const blocked = buildPublicationStrategy({...intro, saved, website: {state: 'available', noindex: true}});
  assert.equal(blocked.channel, 'RPG website and Google discovery');
});

test('distinguishes a noindex directive and canonical URL mismatch from an absent tag', () => {
  const url = 'https://www.rpgexcellence.com/en/publications/test';
  const doc = {querySelector: key => key.startsWith('link') ? {getAttribute: () => '/en/publications/test/'} : null,
    querySelectorAll: () => []};
  assert.equal(inspectPublicationDocument(doc, url).noindex, false);
  const checked = inspectPublicationDocument(doc, url, 'googlebot: noindex');
  assert.equal(checked.noindex, true);
  assert.equal(checked.canonicalState, 'matches');
});
