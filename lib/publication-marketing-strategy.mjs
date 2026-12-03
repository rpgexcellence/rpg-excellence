const count = value => {
  if (typeof value === 'string' && !/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return value != null && Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
};

export function inspectPublicationDocument(doc, url, robotsHeader = '') {
  const title = doc.querySelector('title')?.textContent.trim() || '';
  const heading = doc.querySelector('main h1')?.textContent.trim() || '';
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
  const metaRobots = [...doc.querySelectorAll('meta[name="robots"], meta[name="googlebot"]')]
    .map(node => node.getAttribute('content') || '').join(',');
  const noindex = /(?:^|[\s,:])(?:noindex|none)(?:$|[\s,])/i.test(metaRobots + ',' + robotsHeader);
  let canonicalState = canonical ? 'different' : 'missing';
  if (canonical) {
    try {
      if (new URL(canonical, url).href.replace(/\/$/, '') === url.replace(/\/$/, '')) canonicalState = 'matches';
    } catch {}
  }
  return {state: 'available', title, heading, description, canonicalState, noindex};
}

export function buildPublicationStrategy({publication, buyer, website, remote, saved = {}}) {
  const [audience, need, proof, googlePhrase, amazonPhrase] = publication.buyers[buyer];
  const search = remote?.search;
  const searchReady = search?.state === 'available';
  const traffic = remote?.analytics;
  const stripe = remote?.stripe;
  const impressions = searchReady ? count(search.impressions) : null;
  const clicks = searchReady ? count(search.clicks) : null;
  const sessions = traffic?.state === 'available' ? count(traffic.sessions) : null;
  const purchases = stripe?.state === 'available' ? count(stripe.orders) : null;
  const amazonOrders = count(saved.orders);
  const query = search?.queries?.find(row => row.impressions > 0)?.term || googlePhrase;
  const searchAction = {
    title: 'Improve the Google result and book page',
    detail: 'Use “' + query + '” only where it matches the guide. Put the buyer’s task and the worked example in the page title, opening copy and description.',
    measure: 'Review impressions and clicks to this exact book page.',
  };
  const linkedin = {
    title: 'Test one LinkedIn post with a worked example',
    detail: proof + ' Use the generated LinkedIn link so the post is measurable.',
    measure: 'Track LinkedIn campaign sessions and review the response from the intended audience.',
  };
  const amazon = {
    title: 'Align the Amazon listing to buyer intent',
    detail: 'Use “' + amazonPhrase + '” as a keyword hypothesis. Check that the title, format and description make the benefit clear for this buyer.',
    measure: 'Review Amazon orders for this edition and marketplace.',
  };
  let priority = {channel: 'LinkedIn', reason: 'This buyer problem gives you a concrete message to test while building search and sales evidence.', action: linkedin};
  if (website?.state === 'not_found' || website?.noindex) {
    priority = {
      channel: 'RPG website and Google discovery',
      reason: website.state === 'not_found' ? 'The RPG book page returned a not-found response.' : 'A robots directive on the RPG book page asks search engines to exclude it.',
      action: {title: 'Make the book page available for discovery', detail: 'Check the published product route and its robots settings before promoting the link.', measure: 'Re-run the page check and confirm the intended page is accessible and indexable.'},
    };
  } else if (purchases === 0 && (sessions >= 30 || clicks >= 30)) {
    priority = {
      channel: 'RPG book page and checkout',
      reason: 'The selected period shows traffic and zero completed paid Stripe checkouts for this title.',
      action: {title: 'Check the purchase path and strengthen the offer', detail: 'Walk through the purchase path and place the worked example or sample near the main purchase button. ' + proof, measure: 'Compare completed paid checkouts in the next equivalent reporting period.'},
    };
  } else if (impressions >= 100 && clicks != null && clicks / impressions < 0.02) {
    priority = {channel: 'Google organic search', reason: 'Search Console reported ' + impressions + ' impressions and ' + clicks + ' clicks for this exact book page. Review how the result answers the query.', action: searchAction};
  } else if (amazonOrders > 0) {
    priority = {channel: 'Amazon UK', reason: 'The saved Amazon figures show ' + amazonOrders + ' orders. This is a demand signal for the edition.', action: amazon};
  } else if (website?.missingSitemap || website?.canonicalState === 'different' || search?.indexVerdict === 'FAIL') {
    priority = {
      channel: 'Google discovery',
      reason: search?.indexVerdict === 'FAIL' ? 'Search Console flagged the page’s index status.' :
        website.canonicalState === 'different' ? 'The book page points to a different canonical URL.' : 'The selected product URL was absent from the RPG sitemap checked.',
      action: {title: 'Review the book’s discovery signals', detail: 'Check the canonical URL and sitemap entry against the published book page. Use the book’s exact public URL in the catalogue.', measure: 'Re-run discovery checks and monitor Google impressions.'},
    };
  }
  const actions = [priority.action, ...[searchAction, linkedin, amazon].filter(action => action !== priority.action)].slice(0, 3);
  return {
    publication: publication.title, audience, need, proof,
    hook: publication.hooks[buyer], channel: priority.channel, reason: priority.reason, actions,
    metrics: {impressions, clicks, sessions, purchases, amazonOrders}, period: remote?.period,
    manualPeriod: saved.from && saved.to ? {from: saved.from, to: saved.to} : null,
  };
}
