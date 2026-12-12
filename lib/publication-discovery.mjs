export const CATALOGUE_URL='https://www.rpgexcellence.com/en/publications/';
const publications={
 quality:{title:'Decoding Quality Performance',slug:'decoding-quality-performance',pitch:'Connect quality measures to decisions and verified business results.',hooks:[
 'Which quality KPI changed a management decision at your last review?',
 'If the same defect keeps returning, what would make your quality dashboard useful to operations?',
 'When a client shows you ten quality KPIs, how do you decide which ones belong in management review?'
 ],buyers:[
  ['Quality / IMS managers','Prepare management review and explain which measures deserve attention.','A worked example and worksheets that connect KPIs to action.','quality management review KPI examples','quality KPIs for management review'],
  ['Operations leaders','Prioritise recurring quality losses and avoid reports that stop at counts.','Examples that connect the metric to a decision and a follow-up action.','manufacturing quality performance indicators examples','manufacturing quality KPIs workbook'],
  ['Quality consultants','Give clients a repeatable way to review their quality performance.','A sample worksheet that shows what teams can use in a review.','quality performance review worksheet','quality performance measurement guide']
 ]},
 iso:{title:'Decoding ISO 9001:2026',slug:'decoding-iso-9001-2026',pitch:'Translate quality management requirements into implementation and audit evidence.',hooks:[
 'When you brief a process owner on ISO 9001:2026, what should they actually do on Monday?',
 'What evidence would convince you that a quality process is working in practice?',
 'How do you turn an ISO 9001 clause into a practical action a client can own?'
 ],buyers:[
  ['Quality / IMS managers','Turn requirements into actions and brief process owners.','A clause example that shows what to implement and what evidence to retain.','ISO 9001:2026 implementation guide','ISO 9001:2026 implementation handbook'],
  ['Internal auditors','Decide what to ask for and what evidence supports a finding.','An example of a requirement, audit question and objective evidence.','ISO 9001:2026 audit evidence examples','ISO 9001 internal audit practical guide'],
  ['ISO consultants','Explain requirements in practical language during client work.','A sample clause and worked example they can assess before buying.','ISO 9001:2026 clause by clause guidance','ISO 9001:2026 clause by clause guide']
 ]}
};
export const catalogue=[
 ['global-iso-9001-2026-guide','Global ISO 9001:2026 Guide','quality','ISO 9001:2026 implementation and audit evidence'],
 ['decoding-iso-19011-2026','Decoding ISO 19011:2026','audit','risk-based internal auditing and audit evidence'],
 ['8d-that-works','8D That Works','improvement','8D root cause analysis and corrective action'],
 ['decoding-quality-performance','Decoding Quality Performance','quality','quality management review KPIs'],
 ['iso-9001-2026-clause-4','ISO 9001:2026 Clause 4 — Context','clause','ISO 9001:2026 clause 4 organisational context'],
 ['iso-9001-2026-clause-5','ISO 9001:2026 Clause 5 — Leadership','clause','ISO 9001:2026 clause 5 leadership commitments'],
 ['iso-9001-2026-clause-6','ISO 9001:2026 Clause 6 — Planning','clause','ISO 9001:2026 clause 6 risks and opportunities'],
 ['iso-9001-2026-clause-7','ISO 9001:2026 Clause 7 — Support','clause','ISO 9001:2026 clause 7 competence and support'],
 ['iso-9001-2026-clause-8','ISO 9001:2026 Clause 8 — Operation','clause','ISO 9001:2026 clause 8 operational controls'],
 ['iso-9001-2026-clause-9','ISO 9001:2026 Clause 9 — Performance evaluation','clause','ISO 9001:2026 clause 9 performance evaluation'],
 ['iso-9001-2026-clause-10','ISO 9001:2026 Clause 10 — Improvement','clause','ISO 9001:2026 clause 10 corrective action'],
 ['decoding-iso-9001-2026','Decoding ISO 9001:2026','quality','ISO 9001:2026 implementation and audit evidence'],
 ['iso-9001-2026-technical-insights','ISO 9001:2026 Technical Insights & Poster Collection','quality','ISO 9001:2026 quality management posters and clause guides'],
 ['decoding-environmental-aspects','Decoding Environmental Aspects','environment','environmental aspects register and life cycle assessment'],
 ['decoding-iso-14001-2026','Decoding ISO 14001:2026','environment','ISO 14001:2026 implementation and audit evidence'],
 ['decoding-iso-17025-2017','Decoding ISO/IEC 17025:2017','laboratory','ISO IEC 17025 laboratory competence and audit evidence'],
 ['decoding-iso-45001','Decoding ISO 45001','safety','ISO 45001 operational controls and worker participation'],
 ['your-first-90-days-as-a-manager','Your First 90 Days as a Manager','leadership','priorities for newly appointed managers'],
 ['difficult-conversations-at-work','Difficult Conversations at Work','leadership','difficult conversations and workplace feedback']
];
export const categories={
 quality:['Quality and improvement','Quality / IMS managers','Internal auditors','Quality consultants'],
 audit:['Internal auditing','Audit programme managers','Internal auditors','QHSE and IMS leads'],
 improvement:['Quality and improvement','Corrective action leads','Quality engineers','Operations leaders'],
 clause:['ISO 9001 clause guides','Quality / IMS managers','Internal auditors','Process owners'],
 environment:['Environmental management','Environmental managers','Environmental auditors','Environmental consultants'],
 laboratory:['Laboratory competence','Laboratory quality managers','Technical managers','Laboratory assessors'],
 safety:['Health and safety','Health and safety managers','Safety auditors','Operations leaders'],
 leadership:['Leadership','New managers','Team leaders','Leadership coaches'],
 general:['Other publications','Management system leads','Internal auditors','Consultants']
};
export const savedKey=slug=>slug==='decoding-quality-performance'?'quality':slug==='decoding-iso-9001-2026'?'iso':slug;
export function publicationFor([slug,title,category,topic]){
 const custom=publications[savedKey(slug)];
 if(custom) return custom;
 const [,lead,auditor,practitioner]=categories[category];
 return {slug,title,pitch:'Explore this guide for practical support with '+topic+'.',hooks:[
  'What is the hardest decision your team makes about '+topic+'?',
  'What would you look for to see whether your approach to '+topic+' is working?',
  'How do you turn '+topic+' into a practical action someone can own?'
 ],buyers:[
  [lead,'They need a practical starting point for '+topic+'.','Show an example of a decision this guide can help them make.',topic+' practical guide',topic+' handbook'],
  [auditor,'They need examples of what to ask and what evidence to look for.','Show a question and the kind of evidence a reader could check.',topic+' audit examples',topic+' audit guide'],
  [practitioner,'They need to explain the topic and identify the next action.','Show a short example they can apply in their own work.',topic+' worked example',topic+' practical examples']
 ]};
}

export function readCatalogue(page) {
  const items = new Map();
  const known = new Map(catalogue.map(row => [row[0], row]));
  const catalogueOrigin = new URL(CATALOGUE_URL).origin;
  for (const anchor of page.querySelectorAll('main a[href]')) {
    const label = anchor.textContent.trim().toLowerCase();
    if (label !== 'view & purchase') continue;
    let url;
    try { url = new URL(anchor.getAttribute('href'), CATALOGUE_URL); }
    catch { continue; }
    const match = url.pathname.match(/^\/en\/publications\/([a-z0-9-]+)\/?$/);
    if (!match || url.origin !== catalogueOrigin || items.has(match[1])) continue;

    let card = anchor.parentElement;
    let heading;
    while (card && card.tagName !== 'MAIN') {
      heading = card.querySelector('h2,h3');
      if (heading) break;
      card = card.parentElement;
    }
    const title = heading?.textContent.trim().slice(0, 170);
    if (title) items.set(match[1], known.get(match[1]) || [match[1], title, 'general', title]);
  }
  return [...items.values()];
}

export function campaignLink(slug, placement, buyer, variant) {
  const url = new URL(slug, CATALOGUE_URL);
  const version = variant.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'v1';
  url.search = new URLSearchParams({
    utm_source: 'linkedin', utm_medium: 'organic_social', utm_campaign: slug,
    utm_content: placement + '-buyer-' + (buyer + 1) + '-' + version,
  }).toString();
  return url.href;
}
