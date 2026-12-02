import assert from 'node:assert/strict';
import test from 'node:test';
import {campaignLink, catalogue, publicationFor, readCatalogue} from '../lib/publication-discovery.mjs';
import {navigationForAccess, portalActiveChild} from '../lib/portalNavigation.js';

function publicationLink(href, title, textContent = 'View & purchase') {
  const card = {tagName: 'ARTICLE', querySelector: () => ({textContent: title})};
  return {textContent, parentElement: card, getAttribute: () => href};
}

test('live catalogue includes new titles and removes entries absent from Publications', () => {
  const first = publicationLink('/en/publications/decoding-quality-performance', 'Decoding Quality Performance');
  const newest = publicationLink('/en/publications/new-auditor-guide', 'New Auditor Guide');
  const insight = publicationLink('/en/insights/audit-article', 'Audit article');
  const external = publicationLink('https://another.example/en/publications/fake', 'External book');
  const notListed = publicationLink('/en/publications/draft', 'Draft', 'Coming soon');
  const page = {querySelectorAll: () => [first, newest, newest, insight, external, notListed]};
  const entries = readCatalogue(page);
  assert.deepEqual(entries.map(([slug]) => slug), ['decoding-quality-performance', 'new-auditor-guide']);
  assert.equal(publicationFor(entries[1]).title, 'New Auditor Guide');
  assert.equal(publicationFor(entries[1]).buyers.length, 3);
});

test('every fallback listing has a valid tracked link for the selected LinkedIn audience', () => {
  for (const entry of catalogue) {
    const {slug, buyers} = publicationFor(entry);
    assert.ok(buyers.length);
    const url = new URL(campaignLink(slug, 'company', 1, 'Worked Example'));
    assert.equal(url.pathname, '/en/publications/' + slug);
    assert.equal(url.searchParams.get('utm_source'), 'linkedin');
    assert.equal(url.searchParams.get('utm_content'), 'company-buyer-2-worked-example');
  }
});

test('Publication Discovery appears under the existing Commercial Hub entitlement', () => {
  assert.equal(navigationForAccess({groups: ['dashboard']}).some(group => group.id === 'commercial'), false);
  const commercial = navigationForAccess({groups: ['commercial']}).find(group => group.id === 'commercial');
  assert.equal(portalActiveChild(commercial, '/portal/marketing', 'view=publication-discovery'), commercial.children[0].href);
  assert.equal(portalActiveChild(commercial, '/portal/marketing', ''), null);
});
