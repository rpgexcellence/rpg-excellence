import 'server-only';
import {createSign} from 'node:crypto';
import Stripe from 'stripe';
import {PUBLICATIONS} from './publications.mjs';
import {publication as qualityPublication} from './quality-performance-publication';

const daySeconds = 86400;
const scopes = 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly';
const oauth = 'https://oauth2.googleapis.com/token';
const publicationCodes = new Map([
  ...Object.entries(PUBLICATIONS).map(([code, publication]) => [publication.slug, code]),
  [qualityPublication.slug, qualityPublication.code],
]);

export function validPublicationSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 120;
}

export function dateWindow() {
  const now = Date.now();
  const end = Math.floor(now / (daySeconds * 1000)) * daySeconds;
  const asDate = seconds => new Date(seconds * 1000).toISOString().slice(0, 10);
  // Search Console data can lag. Use the same complete 28-day period across sources.
  return { from: asDate(end - 30 * daySeconds), to: asDate(end - 3 * daySeconds),
    start: end - 30 * daySeconds, end: end - 2 * daySeconds };
}

export async function post(url, body, token) {
  const response = await fetch(url, {
    method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(6500),
    headers: token ? {'Content-Type': 'application/json', Authorization: 'Bearer ' + token} : {'Content-Type': 'application/x-www-form-urlencoded'},
    body: token ? JSON.stringify(body) : body,
  });
  if (!response.ok) throw new Error('Source request failed');
  return response.json();
}

export async function googleToken(secret) {
  const {client_email, private_key} = JSON.parse(secret);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const assertion = encode({alg: 'RS256', typ: 'JWT'}) + '.' + encode({
    iss: client_email, scope: scopes, aud: oauth, iat: now, exp: now + 3600,
  });
  const signature = createSign('RSA-SHA256').update(assertion).sign(private_key, 'base64url');
  const token = await post(oauth, new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: assertion + '.' + signature,
  }));
  if (!token?.access_token) throw new Error('No access token');
  return token.access_token;
}

async function siteSearch(site, bookUrl, period, token) {
  const queryUrl = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(site) + '/searchAnalytics/query';
  const filter = {
    startDate: period.from, endDate: period.to, dataState: 'final',
    dimensionFilterGroups: [{filters: [{dimension: 'page', operator: 'equals', expression: bookUrl}]}],
  };
  const [totals, phrases, inspection] = await Promise.allSettled([
    post(queryUrl, filter, token),
    post(queryUrl, {...filter, dimensions: ['query'], rowLimit: 5}, token),
    post('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {inspectionUrl: bookUrl, siteUrl: site}, token),
  ]);
  if (totals.status !== 'fulfilled') throw new Error('Search figures unavailable');
  const row = totals.value.rows?.[0];
  const index = inspection.status === 'fulfilled' ? inspection.value.inspectionResult?.indexStatusResult : null;
  return {
    state: 'available', impressions: row?.impressions ?? 0, clicks: row?.clicks ?? 0,
    indexVerdict: index?.verdict ?? null, coverage: index?.coverageState ?? null,
    queries: phrases.status === 'fulfilled' ? (phrases.value.rows || []).slice(0, 5).map(r => ({term: r.keys?.[0], clicks: r.clicks, impressions: r.impressions})).filter(r => r.term) : [],
  };
}

async function siteAnalytics(property, slug, period, token) {
  const exact = (fieldName, value) => ({filter: {fieldName, stringFilter: {matchType: 'EXACT', value}}});
  const data = await post('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', {
    dateRanges: [{startDate: period.from, endDate: period.to}], metrics: [{name: 'sessions'}],
    dimensionFilter: {andGroup: {expressions: [exact('sessionSource', 'linkedin'), exact('sessionCampaignName', slug), exact('landingPage', '/en/publications/' + slug)]}},
  }, token);
  if (data.metadata?.subjectToThresholding || data.metadata?.samplingMetadatas?.length) return {state: 'limited'};
  return {state: 'available', sessions: Number(data.rows?.[0]?.metricValues?.[0]?.value ?? 0)};
}

async function checkoutOrders(secret, slug, period) {
  const code = publicationCodes.get(slug);
  if (!code) return {state: 'not_mapped'};
  if (!secret || !/^(sk|rk)_live_/.test(secret)) return {state: 'not_connected'};
  const stripe = new Stripe(secret, {timeout: 7500, maxNetworkRetries: 0});
  let cursor, orders = 0;
  for (let page = 0; page < 4; page += 1) {
    const batch = await stripe.checkout.sessions.list({
      created: {gte: period.start, lt: period.end}, status: 'complete', limit: 100,
      ...(cursor ? {starting_after: cursor} : {}),
    });
    orders += batch.data.filter(session => session.livemode && session.mode === 'payment' &&
      session.payment_status === 'paid' && session.metadata?.purchase_type === 'digital_publication' &&
      session.metadata?.publication_code === code).length;
    if (!batch.has_more) return {state: 'available', orders};
    cursor = batch.data.at(-1)?.id;
    if (!cursor) break;
  }
  return {state: 'limited'};
}

export async function collect(source, work) {
  try { return await work(); }
  catch { return {state: 'unavailable', source}; }
}

export async function publicationMarketingEvidence(slug, env = process.env) {
  const period = dateWindow();
  const bookUrl = 'https://www.rpgexcellence.com/en/publications/' + slug;
  const secret = env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON;
  const site = env.PUBLICATION_SEARCH_CONSOLE_PROPERTY;
  const property = env.PUBLICATION_GA4_PROPERTY_ID;
  const token = secret && (site || /^\d+$/.test(property || '')) ? googleToken(secret) : null;
  const [search, analytics, stripe] = await Promise.all([
    collect('search', async () => token && site ? siteSearch(site, bookUrl, period, await token) : {state: 'not_connected'}),
    collect('analytics', async () => token && /^\d+$/.test(property || '') ? siteAnalytics(property, slug, period, await token) : {state: 'not_connected'}),
    collect('stripe', () => checkoutOrders(env.STRIPE_SECRET_KEY, slug, period)),
  ]);
  return {period: {from: period.from, to: period.to}, search, analytics, stripe};
}
