'use client';

import {inspectPublicationDocument} from '../../../lib/publication-marketing-strategy.mjs';
import styles from './publication-discovery.module.css';

const sourceStates = {
  available: 'Collected',
  not_connected: 'Connection required',
  unavailable: 'Temporarily unavailable',
  limited: 'Incomplete coverage',
  not_mapped: 'Checkout mapping unavailable',
};
const showCount = value => value == null ? 'Unavailable' : new Intl.NumberFormat('en-GB').format(value);

async function inspectWebsite(path, signal) {
  const response = await fetch(path, {cache: 'no-store', credentials: 'omit', signal});
  if (!response.ok) return {state: response.status === 404 ? 'not_found' : 'unavailable'};
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  return inspectPublicationDocument(doc, new URL(path, 'https://www.rpgexcellence.com').href, response.headers.get('x-robots-tag') || '');
}

async function checkSitemap(bookUrl, signal) {
  const response = await fetch('/sitemap.xml', {cache: 'no-store', credentials: 'omit', signal});
  if (!response.ok) return null;
  const doc = new DOMParser().parseFromString(await response.text(), 'application/xml');
  const locations = [...doc.querySelectorAll('loc')];
  return locations.length ? locations.some(node => node.textContent.trim() === bookUrl) : null;
}

export async function collectMarketingEvidence(slug, signal) {
  const path = '/en/publications/' + slug;
  const results = await Promise.allSettled([
    inspectWebsite(path, signal),
    checkSitemap('https://www.rpgexcellence.com' + path, signal),
    fetch('/api/portal/marketing/publication-evidence?publication=' + encodeURIComponent(slug), {
      cache: 'no-store', signal,
    }).then(response => response.ok ? response.json() : null),
  ]);
  const [site, sitemap, reports] = results;
  const website = site.status === 'fulfilled' ? site.value : {state: 'unavailable'};
  website.missingSitemap = sitemap.status === 'fulfilled' && sitemap.value === false;
  website.sitemapChecked = sitemap.status === 'fulfilled' && sitemap.value != null;
  return {website, remote: reports.status === 'fulfilled' ? reports.value : null};
}

function ReportStatus({source}) {
  return <span className={styles.muted}>{sourceStates[source?.state] || 'Unavailable'}</span>;
}

export default function PublicationMarketingStrategy({result, tracked, post, copy, onEdit, children}) {
  const {plan, evidence: {website, remote}} = result;
  const {impressions, clicks, sessions, purchases, amazonOrders} = plan.metrics;
  return <div className={styles.strategy}>
    <section className={styles.card}>
      <p className={styles.muted}>{plan.publication} · {plan.audience}</p>
      <h2>Start with {plan.channel}</h2>
      <p>{plan.reason}</p>
      <h3>LinkedIn campaign</h3>
      {post ? <>
        <p className={styles.muted}>RPG handles this generated draft under the <a href="/en/privacy#linkedin-publishing">Privacy Notice</a>. Use Edit campaign to change it.</p>
        <label htmlFor="strategy-campaign-post">Campaign message</label>
        <textarea id="strategy-campaign-post" readOnly value={post}/>
        <label htmlFor="strategy-campaign-link">Tracked LinkedIn campaign link</label>
        <input id="strategy-campaign-link" readOnly value={tracked}/>
      </> : <p>Add a practical example in the LinkedIn campaign editor to generate the draft.</p>}
      <div className={styles.controls}>
        {post && <button className={styles.primaryAction} type="button" onClick={() => copy('strategy-campaign-post', 'Campaign copied.')}>Copy full campaign</button>}
        <button type="button" onClick={onEdit}>{post ? 'Edit campaign' : 'Create campaign'}</button>
      </div>
      {children}
    </section>
    <section className={styles.card}>
      <h2>What to do next</h2>
      <ol className={styles.actionList}>{plan.actions.map(action => <li key={action.title}>
        <h3>{action.title}</h3><p>{action.detail}</p><p><strong>Measure</strong> {action.measure}</p>
      </li>)}</ol>
      <p className={styles.muted}>Review after one equivalent reporting period. The priority is a recommendation based on the evidence collected.</p>
    </section>
    <section className={styles.card}>
      <h2>Evidence collected</h2>
      {plan.period && <p className={styles.muted}>Reporting period {plan.period.from} to {plan.period.to}</p>}
      <dl className={styles.evidence}>
        <div><dt>RPG product page</dt><dd>{website.state === 'available' ? <>
          {website.heading || website.title || 'Page found'} · {website.noindex ? 'Noindex directive detected' : 'No noindex directive detected'} · {website.sitemapChecked ? website.missingSitemap ? 'URL absent from sitemap' : 'URL found in sitemap' : 'Sitemap unavailable'}
        </> : website.state === 'not_found' ? 'Page returned 404' : 'Page check unavailable'}</dd></div>
        <div><dt>Google Search Console</dt><dd><ReportStatus source={remote?.search}/>{impressions != null && <p>{showCount(impressions)} impressions · {showCount(clicks)} clicks</p>}
          {remote?.search?.coverage && <p>{remote.search.coverage}</p>}
          {!!remote?.search?.queries?.length && <ul>{remote.search.queries.map(query => <li key={query.term}>{query.term} · {showCount(query.impressions)} impressions</li>)}</ul>}
        </dd></div>
        <div><dt>LinkedIn website traffic · Google Analytics</dt><dd><ReportStatus source={remote?.analytics}/>{sessions != null && <p>{showCount(sessions)} campaign sessions</p>}<p className={styles.muted}>LinkedIn post-level impressions require a LinkedIn reporting connection.</p></dd></div>
        <div><dt>RPG paid checkouts · Stripe</dt><dd><ReportStatus source={remote?.stripe}/>{purchases != null && <p>{showCount(purchases)} paid checkouts for this title · all sources</p>}</dd></div>
        <div><dt>Amazon KDP</dt><dd>{amazonOrders == null ? 'KDP reporting connection unavailable' : <>{showCount(amazonOrders)} orders from a previously saved test{plan.manualPeriod && <> · {plan.manualPeriod.from} to {plan.manualPeriod.to}</>}</>}</dd></div>
      </dl>
    </section>
  </div>;
}
