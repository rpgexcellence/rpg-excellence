import assert from 'node:assert/strict';
import test from 'node:test';
import {campaignLink, catalogue, publicationFor, readCatalogue} from '../lib/publication-discovery.mjs';
import {buildLinkedInCampaign, formatLinkedInCampaign} from '../lib/linkedin-publication-campaign.mjs';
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

test('ISO 19011 generates decision-led campaigns that vary by audience and format', () => {
  const publication = publicationFor(catalogue.find(([slug]) => slug === 'decoding-iso-19011-2026'));
  const compose = (buyer, angle) => buildLinkedInCampaign({publication, buyer, angle, placement: 'company', variant: 'v2'});
  const manager = compose(0, 'scenario');
  const auditor = compose(1, 'scenario');
  const checklist = compose(0, 'checklist');
  const discussion = compose(0, 'discussion');
  assert.match(manager.body, /^You have one audit day left/);
  assert.match(auditor.body, /^A finding has returned after closure/);
  assert.match(checklist.body, /• Review the evidence/);
  assert.match(discussion.body, /^When would you move this audit up the programme/);
  for (const [campaign, content] of [[manager, 'company-buyer-1-scenario-v2'], [auditor, 'company-buyer-2-scenario-v2'], [checklist, 'company-buyer-1-checklist-v2']]) {
    const url = new URL(campaign.tracked);
    assert.equal(url.searchParams.get('utm_campaign'), publication.slug);
    assert.equal(url.searchParams.get('utm_content'), content);
    const post = formatLinkedInCampaign(campaign);
    assert.match(post, /Decoding ISO 19011:2026/);
    assert.equal(post.split(campaign.tracked).length, 2);
    assert.doesNotMatch(post, /Show an example|They need/);
  }
});

test('unknown publications use an editor-provided example without inventing book content', () => {
  const publication = publicationFor(['new-guide', 'New Guide', 'general', 'process improvement']);
  const options = {publication, buyer: 0, angle: 'checklist', placement: 'personal', variant: ''};
  assert.equal(formatLinkedInCampaign(buildLinkedInCampaign(options)), '');
  const campaign = buildLinkedInCampaign({...options, opening: 'The handover is late. What can you check?', example: 'Compare the handover log with the shift record.'});
  assert.match(campaign.body, /Compare the handover log with the shift record/);
  assert.match(campaign.body, /New Guide from RPG Excellence/);
  assert.equal(formatLinkedInCampaign({...campaign, body: '   '}), '');
  assert.equal(new URL(campaign.tracked).searchParams.get('utm_content'), 'personal-buyer-1-checklist-v1');
});

test('all catalogue publications produce substantive campaign copy', () => {
  for (const entry of catalogue) {
    const publication = publicationFor(entry);
    const campaign = buildLinkedInCampaign({publication, buyer: 0, angle: 'scenario', placement: 'newsletter', variant: 'v1'});
    assert.ok(campaign.body.length > 160, publication.slug);
    assert.match(campaign.body, /Further reading/, publication.slug);
  }
});
