'use client';

import {useEffect, useRef, useState} from 'react';
import {CATALOGUE_URL, catalogue, categories, publicationFor, readCatalogue, savedKey} from '../../../lib/publication-discovery.mjs';
import styles from './publication-discovery.module.css';
import LinkedInPublishing from './LinkedInPublishing';
import PublicationMarketingStrategy, {collectMarketingEvidence} from './PublicationMarketingStrategy';
import {buildLinkedInCampaign, formatLinkedInCampaign, linkedinCampaignAngles} from '../../../lib/linkedin-publication-campaign.mjs';
import {buildPublicationStrategy} from '../../../lib/publication-marketing-strategy.mjs';

const steps = [
  ['audience', 'Audience', 'Choose a publication and buyer', 'Pick a guide and choose a likely reader. Check what would help them decide to buy.'],
  ['search', 'Search discovery', 'Check Google and Amazon', 'Try the buyer’s search phrase, then the exact title. Check the author and edition on Amazon.'],
  ['linkedin', 'LinkedIn', 'Create a LinkedIn campaign', 'Choose an audience and post format, then review and copy the campaign.'],
  ['strategy', 'Marketing strategy', 'Generate a marketing strategy', 'Collect evidence and build a campaign plan for the selected buyer.'],
  ['results', 'Test results', 'Record the results', 'Use the same dates for search clicks, LinkedIn visits and sales. Enter Amazon orders separately.'],
];

const metrics = [
  ['RPG website', [['impressions', 'Google impressions'], ['clicks', 'Google clicks'], ['purchases', 'RPG purchases']]],
  ['Amazon UK', [['orders', 'Amazon orders']]],
  ['LinkedIn', [['linkedin_impressions', 'Post impressions'], ['linkedin_sessions', 'LinkedIn campaign sessions'], ['linkedin_purchases', 'LinkedIn-attributed RPG purchases']]],
];
const google = query => 'https://www.google.co.uk/search?q=' + encodeURIComponent(query);
const amazon = query => 'https://www.amazon.co.uk/s?i=stripbooks&k=' + encodeURIComponent(query);
const LinkOut = ({href, children}) => <a className={styles.button} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

export default function PublicationDiscovery({accountId}) {
  const [entries, setEntries] = useState(catalogue);
  const [catalogueState, setCatalogueState] = useState('Checking the live RPG catalogue…');
  const [selected, setSelected] = useState('decoding-quality-performance');
  const [view, setView] = useState('audience');
  const [buyer, setBuyer] = useState(0);
  const [placement, setPlacement] = useState('personal');
  const [variant, setVariant] = useState('v1');
  const [angle, setAngle] = useState('scenario');
  const [briefs, setBriefs] = useState({});
  const [drafts, setDrafts] = useState({});
  const [status, setStatus] = useState('');
  const [records, setRecords] = useState({});
  const [analysis, setAnalysis] = useState(null);
  const [running, setRunning] = useState(false);
  const analysisRequest = useRef(null);
  useEffect(() => () => analysisRequest.current?.abort(), []);
  const storageKey = 'rpg-publication-discovery-v1:' + accountId;
  const linkedinDraftKey = 'rpg-linkedin-connect-draft:' + accountId;

  useEffect(() => {
    const url = new URL(window.location.href);
    const outcome = url.searchParams.get('linkedin');
    if (!outcome) return;
    try {
      const raw = sessionStorage.getItem(linkedinDraftKey);
      sessionStorage.removeItem(linkedinDraftKey);
      if (raw) {
        const {publicationSlug, audienceIndex, destination, format, version, campaignBrief, campaignDraft} = JSON.parse(raw);
        setSelected(publicationSlug);
        setBuyer(audienceIndex);
        setPlacement(destination);
        setAngle(format);
        setVariant(version);
        setBriefs(campaignBrief);
        setDrafts(campaignDraft);
      }
    } catch {}
    setView('linkedin');
    setStatus({
      connected: 'Your LinkedIn profile is connected. Review your campaign before publishing.',
      cancelled: 'LinkedIn authorisation was cancelled.',
      consent_required: 'Review and accept the LinkedIn data notice to connect your profile.',
      setup: 'LinkedIn publishing needs to be configured for this workspace.',
      failed: 'RPG could not connect to LinkedIn. Check the developer app settings and try again.',
    }[outcome] || '');
    url.searchParams.delete('linkedin');
    window.history.replaceState(null, '', url);
  }, [linkedinDraftKey]);

  useEffect(() => {
    try {setRecords(JSON.parse(localStorage.getItem(storageKey) || '{}') || {});} catch {}
  }, [storageKey]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(new URL(CATALOGUE_URL).pathname.replace(/\/$/, ''), {
      cache: 'no-store', credentials: 'omit', signal: controller.signal,
    })
      .then(response => {
        if (!response.ok) throw new Error('Catalogue unavailable');
        return response.text();
      })
      .then(html => {
        if (controller.signal.aborted) return;
        const listed = readCatalogue(new DOMParser().parseFromString(html, 'text/html'));
        if (!listed.length) throw new Error('No publications found');
        setEntries(listed);
        setSelected(previous => listed.some(([slug]) => slug === previous) ? previous : listed[0][0]);
        setCatalogueState('Live RPG catalogue');
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogueState('Live catalogue unavailable. Showing the last verified list.');
      });
    return () => controller.abort();
  }, []);

  const entry = entries.find(([slug]) => slug === selected) || entries[0];
  const publication = publicationFor(entry);
  const [audience, need, proof, googlePhrase, amazonPhrase] = publication.buyers[buyer];
  const bookUrl = new URL(publication.slug, CATALOGUE_URL).href;
  const brief = briefs[publication.slug] || {};
  const campaign = buildLinkedInCampaign({publication, buyer, placement, angle, variant, ...brief});
  const {tracked} = campaign;
  const draft = drafts[tracked];
  const body = draft?.source === campaign.body ? draft.body : campaign.body;
  const post = formatLinkedInCampaign({...campaign, body});
  const resultKey = savedKey(publication.slug);
  const saved = records[resultKey] || {};
  const strategyKey = publication.slug + ':' + buyer;
  const currentAnalysis = analysis?.key === strategyKey ? analysis : null;
  const groups = new Map();
  for (const row of entries) {
    const group = row[2];
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(row);
  }

  function open(step) {setView(step);setStatus('');}
  function saveForConnection() {
    try {
      sessionStorage.setItem(linkedinDraftKey, JSON.stringify({
        publicationSlug: publication.slug, audienceIndex: buyer, destination: placement, format: angle,
        version: variant, campaignBrief: briefs, campaignDraft: drafts,
      }));
    } catch {}
  }
  function updateBrief(field, value) {
    setBriefs(previous => ({...previous, [publication.slug]: {...previous[publication.slug], [field]: value}}));
    setStatus('');
  }
  function updateDraft(value) {
    setDrafts(previous => ({...previous, [tracked]: {source: campaign.body, body: value}}));
    setStatus('');
  }
  function resetDraft() {
    setDrafts(previous => {
      const next = {...previous};
      delete next[tracked];
      return next;
    });
    setStatus('Original draft restored.');
  }
  async function generateStrategy() {
    open('strategy');
    analysisRequest.current?.abort();
    const controller = new AbortController();
    analysisRequest.current = controller;
    setRunning(true);
    setAnalysis(null);
    const evidence = await collectMarketingEvidence(publication.slug, controller.signal);
    if (controller.signal.aborted) return;
    setAnalysis({key: strategyKey, evidence, plan: buildPublicationStrategy({publication, buyer, saved, ...evidence})});
    setRunning(false);
  }
  async function copy(field, success, value) {
    const input = document.getElementById(field);
    try {await navigator.clipboard.writeText(value ?? input.value);setStatus(success);}
    catch {
      const target = value == null ? input : document.getElementById('discovery-full-post');
      if (value != null) target.closest('details').open = true;
      target.focus();
      target.select();
      setStatus('Text selected. Use your usual copy shortcut.');
    }
  }
  function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (!values.from || !values.to || values.from > values.to) {
      setStatus('Select a valid reporting period.');
      return;
    }
    const next = {...records, [resultKey]: values};
    setRecords(next);
    try {localStorage.setItem(storageKey, JSON.stringify(next));setStatus('Results saved in this browser.');}
    catch {setStatus('Results saved for this visit.');}
  }

  return <section className={styles.layout} aria-label="Publication discovery">
    <div className={styles.selector}>
      <label htmlFor="discovery-publication">Publication</label>
      <select id="discovery-publication" disabled={running} value={publication.slug} onChange={event => {
        setSelected(event.target.value);setBuyer(0);setStatus('');
      }}>
        {[...groups].map(([group, rows]) => <optgroup key={group} label={categories[group][0]}>
          {rows.map(([slug, title]) => <option key={slug} value={slug}>{title}</option>)}
        </optgroup>)}
      </select>
      <p className={styles.muted} role="status">{entries.length} publications · {catalogueState}</p>
      <div className={styles.controls}><button type="button" onClick={() => open('linkedin')}>Create LinkedIn campaign</button><button className={styles.primaryAction} type="button" disabled={running} onClick={generateStrategy}>
        {running ? 'Collecting evidence…' : 'Generate marketing strategy'}
      </button></div>
    </div>
    <aside className={styles.instructions} aria-labelledby="discovery-guide">
      <h2 id="discovery-guide">How to run the test</h2>
      <ol>{steps.map(([key,, title, text]) => <li key={key} aria-current={key === view ? 'step' : undefined}>
        <strong>{title}</strong><p>{text}</p>
      </li>)}</ol>
    </aside>
    <div className={styles.workspace}>
      <nav className={styles.controls} aria-label="Publication Discovery views">
        {steps.map(([key, label]) => <button key={key} type="button" aria-pressed={key === view} onClick={() => open(key)}>{label}</button>)}
      </nav>
      {view === 'audience' && <div className={styles.card}>
        <h2>{publication.title}</h2><p>{publication.pitch}</p>
        <div className={styles.controls} aria-label="Buyer profiles">
          {publication.buyers.map(([name], i) => <button key={name} type="button" aria-pressed={i === buyer} disabled={running} onClick={() => setBuyer(i)}>{name}</button>)}
        </div>
        <div className={styles.columns}><div><h3>Why they would buy</h3><p>{need}</p></div><div><h3>What would help them decide</h3><p>{proof}</p></div></div>
        <div className={styles.controls}><button type="button" onClick={() => open('search')}>Test their search phrases</button></div>
      </div>}
      {view === 'search' && <>
        <div className={styles.card}><h2>Search as a {audience.toLowerCase()}</h2><p>Try the topic first, then look up the exact title.</p></div>
        <div className={styles.columns}>
          <div className={styles.card}><h3>Google · RPG website</h3><p>{googlePhrase}</p>
            <div className={styles.controls}><LinkOut href={google(googlePhrase)}>Search topic</LinkOut><LinkOut href={google(publication.title + ' RPG Excellence')}>Search exact title</LinkOut><LinkOut href={bookUrl}>Open RPG page</LinkOut><LinkOut href="https://search.google.com/search-console">Search Console</LinkOut></div>
          </div>
          <div className={styles.card}><h3>Amazon UK · book listing</h3><p>{amazonPhrase}</p>
            <div className={styles.controls}><LinkOut href={amazon(amazonPhrase)}>Search topic</LinkOut><LinkOut href={amazon(publication.title)}>Search exact title</LinkOut><LinkOut href="https://kdpreports.amazon.com/">KDP Reports</LinkOut></div>
          </div>
        </div>
      </>}
      {view === 'linkedin' && <div className={styles.columns}>
        <div className={styles.card}>
          <h2>LinkedIn campaign</h2>
          <label htmlFor="linkedin-buyer">Audience</label>
          <select id="linkedin-buyer" value={buyer} disabled={running} onChange={event => {setBuyer(Number(event.target.value));setStatus('');}}>
            {publication.buyers.map(([name], index) => <option key={name} value={index}>{name}</option>)}
          </select>
          <label htmlFor="discovery-placement">Where will you publish?</label>
          <select id="discovery-placement" value={placement} onChange={event => {setPlacement(event.target.value);setStatus('');}}>
            <option value="personal">Personal profile</option>
            <option value="company">RPG company page</option>
            <option value="newsletter">LinkedIn newsletter</option>
          </select>
          <label htmlFor="linkedin-angle">Campaign format</label>
          <select id="linkedin-angle" value={angle} onChange={event => {setAngle(event.target.value);setStatus('');}}>
            {linkedinCampaignAngles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <label htmlFor="discovery-variant">Tracking version</label>
          <input id="discovery-variant" maxLength={40} value={variant} onChange={event => {setVariant(event.target.value);setStatus('');}}/>
          <label htmlFor="discovery-link">Campaign link</label><input id="discovery-link" readOnly value={tracked}/>
          <div className={styles.controls}><button type="button" onClick={() => copy('discovery-link', 'Link copied.')}>Copy link</button><LinkOut href={tracked}>Open link</LinkOut></div>
        </div>
        <div className={styles.card}>
          <h2>Campaign draft</h2>
          <details key={publication.slug} open={campaign.requiresBrief || undefined}>
            <summary>{campaign.requiresBrief ? 'Add a publication-specific example' : 'Use your own opening or example'}</summary>
            <label htmlFor="linkedin-opening">Opening line</label>
            <input id="linkedin-opening" maxLength={220} value={brief.opening || ''} onChange={event => updateBrief('opening', event.target.value)}/>
            <label htmlFor="linkedin-example">Illustrative example</label>
            <textarea id="linkedin-example" className={styles.shortInput} rows={3} maxLength={600} value={brief.example || ''} onChange={event => updateBrief('example', event.target.value)}/>
          </details>
          {campaign.body ? <>
            <p className={styles.muted}>You can edit this generated draft. RPG handles it under the <a href="/en/privacy#linkedin-publishing">Privacy Notice</a>.</p>
            <label htmlFor="discovery-post">Edit post text</label>
            <textarea id="discovery-post" value={body} onChange={event => updateDraft(event.target.value)}/>
            <p className={styles.muted}>The tracked link and any hashtags are included when you copy the post.</p>
            <div className={styles.controls}>
              <button className={styles.primaryAction} type="button" disabled={!post} onClick={() => copy('discovery-post', 'Campaign copied.', post)}>Copy full campaign</button>
              {draft?.source === campaign.body && <button type="button" onClick={resetDraft}>Restore original draft</button>}
            </div>
            <details>
              <summary>Preview full campaign</summary>
              <label htmlFor="discovery-full-post">Post with tracked link</label>
              <textarea id="discovery-full-post" readOnly value={post}/>
            </details>
          </> : <p>Enter an opening line and a short example to generate this campaign.</p>}
          <LinkedInPublishing post={post} placement={placement} saveForConnection={saveForConnection}/>
        </div>
      </div>}
      {view === 'strategy' && (currentAnalysis
        ? <PublicationMarketingStrategy result={currentAnalysis} tracked={tracked} post={post} copy={copy} onEdit={() => open('linkedin')}>
            <LinkedInPublishing post={post} placement={placement} saveForConnection={saveForConnection}/>
          </PublicationMarketingStrategy>
        : <section className={styles.card} aria-busy={running}>
            <h2>{running ? 'Collecting evidence' : 'Marketing strategy'}</h2>
            <p>{running ? 'Checking the book page, sitemap and available reporting connections.' : 'Generate a plan for the selected publication and buyer. The tool checks the page and connected data automatically.'}</p>
          </section>)}
      {view === 'results' && <form className={styles.card} key={resultKey} onSubmit={save}>
        <h2>{publication.title}</h2><p>Enter the figures for the same reporting period. Leave unknown values blank.</p>
        <div className={styles.columns}>
          <label>From<input type="date" name="from" defaultValue={saved.from} required/></label>
          <label>To<input type="date" name="to" defaultValue={saved.to} required/></label>
        </div>
        <div className={styles.columns}>{metrics.map(([heading, fields]) => <div key={heading}>
          <h3>{heading}</h3>
          {fields.map(([key, label]) => <label key={key}>{label}<input name={key} type="number" min="0" step="1" defaultValue={saved[key]}/></label>)}
          {heading === 'Amazon UK' && <label>Amazon reference<input name="reference" maxLength={240} defaultValue={saved.reference} placeholder="ASIN or product URL"/></label>}
        </div>)}</div>
        <p>Count LinkedIn-attributed purchases only when your website can link a completed sale to that campaign.</p>
        <div className={styles.controls}><button type="submit">Save test results</button></div>
      </form>}
      {status && <p role="status" className={styles.status}>{status}</p>}
      <p className={styles.muted}>Buyer profiles are hypotheses. Optional test results are saved in this browser.</p>
    </div>
  </section>;
}
