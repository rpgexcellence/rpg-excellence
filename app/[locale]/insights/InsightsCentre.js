"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import NewsletterSignup from "../../../components/NewsletterSignup";
import { insightsTopics as topics } from "../../../lib/insights-topics";

const standards = {
  qms: "9001", ems: "14001", ohsms: "45001", isms: "27001", bcms: "22301",
  bcp: "continuity", esg: "sustainability", capa: "corrective action", rca: "root cause",
};

const audience = {
  "Quality management": "Quality managers, laboratory teams and process owners",
  "Environment & sustainability": "Environmental managers and sustainability teams",
  "Health & safety": "Health and safety teams and operational leaders",
  "Auditing & assurance": "Internal auditors and assurance professionals",
  "Information security": "Information security and risk teams",
  "Business continuity": "Continuity planners and operational leaders",
  "Leadership & governance": "Executives, directors, managers and assurance professionals",
  "RPG Intelligence": "RPG Intelligence users and management system teams",
};

function words(text) {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function relevance(edition, query) {
  const explicitIssue = query.trim().match(/^issue\s*#?\s*(\d+)$/i);
  if (explicitIssue) return Number(explicitIssue[1]) === Number(edition.number) ? 12 : -1;

  const title = edition.title.toLowerCase();
  const text = [
    title, edition.description, ...edition.categories, ...edition.tags,
  ].join(" ").toLowerCase();
  let score = 0;
  for (const word of words(query)) {
    if (word === "issue") {
      continue;
    }
    if (/^\d{1,3}$/.test(word) && Number(word) === Number(edition.number)) {
      score += 12;
    } else if (title.includes(word)) {
      score += 5;
    } else if (text.includes(word) || (standards[word] && text.includes(standards[word]))) {
      score += 2;
    } else {
      return -1;
    }
  }
  return score;
}

function EditionCard({ edition, onShare, onRead }) {
  const [flipped, setFlipped] = useState(false);
  const frontButton = useRef(null);
  const backButton = useRef(null);
  const category = edition.categories[0];

  function flip() {
    setFlipped(!flipped);
    const target = flipped ? frontButton : backButton;
    requestAnimationFrame(() => target.current?.focus({ preventScroll: true }));
  }

  return (
    <article className={`ic-card${flipped ? " ic-flipped" : ""}`}>
      <div className="ic-faces">
        <div className="ic-front" inert={flipped}>
          <div className={edition.framedArtwork ? "ic-front-media ic-artwork-frame" : "ic-front-media"}>
            {edition.image
              ? <img src={edition.image} alt="" loading="lazy" decoding="async" />
              : <div className="ic-fallback-art">{category || "RPG Insights"}</div>}
            <span className="ic-issue">Issue {edition.number}</span>
          </div>
          <div className="ic-front-body">
            <p className="ic-category">{category}</p>
            <h3>{edition.title}</h3>
            <div className="ic-actions">
              <Link className="ic-button ic-navy ic-small-link" href={edition.href} onClick={() => onRead(edition)}>Explore edition</Link>
              <button className="ic-button ic-secondary ic-small-link" type="button" ref={frontButton} onClick={flip} aria-label={`Inside issue ${edition.number}`}>Inside edition</button>
            </div>
          </div>
        </div>
        <div className="ic-back" inert={!flipped}>
          <p className="ic-eyebrow">Inside issue {edition.number}</p>
          <h3>{edition.title}</h3>
          <p>{edition.description}</p>
          {edition.tags.length > 0 && <ul>{edition.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
          {audience[category] && <p><strong>For</strong> {audience[category]}</p>}
          {edition.related && <p><Link href={edition.related}>Related RPG resource</Link></p>}
          <div className="ic-actions">
            <Link className="ic-button ic-navy ic-small-link" href={edition.href} onClick={() => onRead(edition)}>Read full edition</Link>
            <button className="ic-button ic-secondary ic-small-link" type="button" onClick={() => onShare(edition)}>Share</button>
            <button className="ic-quiet" type="button" ref={backButton} onClick={flip} aria-label={`Back to cover for issue ${edition.number}`}>Back to cover</button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function InsightsCentre({ editions, featuredNumber, locale, workspaceHref }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [limit, setLimit] = useState(6);
  const [shared, setShared] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");
  const dialog = useRef(null);
  const loadMoreTarget = useRef(null);
  const featured = editions.find(edition => edition.number === featuredNumber) ?? editions[0];
  const isAll = !topic && !query.trim();
  const filtered = editions
    .filter(edition => (!isAll || edition !== featured) && (!topic || edition.categories.includes(topic)))
    .map(edition => ({ edition, score: relevance(edition, query) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score);
  const shown = filtered.slice(0, limit);

  function track(name, edition) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, { issue_number: edition.number, issue_title: edition.title });
    }
  }

  function share(edition) {
    setShared({ title: edition.title, url: new URL(edition.href, window.location.origin).href });
    setCopyMessage("");
    dialog.current.showModal();
    track("insights_share_open", edition);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shared.url);
      setCopyMessage("Link copied.");
    } catch {
      setCopyMessage("Select the link above to copy it.");
    }
  }

  return (
    <main className="ic-centre">
      <section className="ic-hero" aria-labelledby="insights-title">
        <div className="ic-wrap">
          <div className="ic-hero-copy">
            <p className="ic-crumb">Knowledge Centre / Insights</p>
            <p className="ic-eyebrow">RPG Insights · Knowledge &amp; Intelligence</p>
            <h1 id="insights-title">Knowledge that drives excellence.</h1>
            <p>Expert perspectives on international standards, business assurance, risk, leadership and organisational performance.</p>
            <div className="ic-actions">
              <a className="ic-button" href="#library">Explore insights</a>
              <a className="ic-button ic-outline" href="#newsletter">Subscribe free</a>
              {workspaceHref && <Link className="ic-button ic-outline" href={workspaceHref}>Editorial workspace</Link>}
            </div>
            <div className="ic-stats">
              <span><strong>{editions.length}</strong>Published editions</span>
              <span><strong>Global</strong>Standards coverage</span>
              <span><strong>Free</strong>Professional insights</span>
            </div>
          </div>
          {featured && (
            <article className={featured.framedArtwork ? "ic-feature ic-feature-framed" : "ic-feature"} aria-label="Featured edition">
              {featured.image && <img src={featured.image} className={featured.number === "036" && featured.image === "/insights/one-decision-three-conversations.webp" ? "ic-feature-photo" : undefined} alt="" fetchPriority="high" />}
              <div className="ic-feature-copy">
                <p className="ic-eyebrow">{featuredNumber ? "Featured edition" : "Latest edition"} · Issue {featured.number}</p>
                <div>
                  <h2>{featured.title}</h2>
                  <p>{featured.number === "036" ? "Scenario-based training for leaders, auditors and workplace inspectors." : featured.description}</p>
                </div>
                <Link className="ic-button ic-navy ic-small-link" href={featured.href} onClick={() => track("insights_edition_open", featured)}>Explore edition</Link>
              </div>
            </article>
          )}
        </div>
      </section>

      <section id="library" className="ic-library ic-wrap" aria-labelledby="insights-library-title">
        <div className="ic-library-head">
          <h2 id="insights-library-title" ref={loadMoreTarget} tabIndex={-1}>Explore the insights library</h2>
          <label className="ic-search">
            <span aria-hidden="true">⌕</span>
            <input type="search" aria-label="Search editions" placeholder="Search by topic, standard or issue" value={query} onChange={event => { setQuery(event.target.value); setLimit(6); }} />
          </label>
        </div>
        <div className="ic-topics" role="group" aria-label="Filter editions by topic">
          {["", ...topics].map(value => (
            <button key={value} className="ic-pill" type="button" aria-pressed={topic === value} onClick={() => { setTopic(value); setLimit(6); }}>{value || "All editions"}</button>
          ))}
        </div>
        <p className="ic-result-line" role="status">
          {filtered.length} {isAll ? "more editions" : filtered.length === 1 ? "edition" : "editions"}
          {filtered.length > limit && ` · Showing ${limit}`}
        </p>
        {shown.length > 0 ? (
          <div className="ic-grid">
            {shown.map(({ edition }) => <EditionCard key={edition.number} edition={edition} onShare={share} onRead={item => track("insights_edition_open", item)} />)}
          </div>
        ) : <p className="ic-empty">No matching editions. Try another topic, standard or issue number.</p>}
        {filtered.length > limit && (
          <div className="ic-more">
            <button className="ic-button ic-secondary" type="button" onClick={() => {
              setLimit(limit + 6);
              if (filtered.length <= limit + 6) {
                requestAnimationFrame(() => loadMoreTarget.current?.focus({ preventScroll: true }));
              }
            }}>Show more editions</button>
          </div>
        )}
      </section>

      <section className="ic-related" aria-labelledby="insights-resources-title">
        <div className="ic-wrap">
          <h2 id="insights-resources-title">Related RPG resources</h2>
          <div className="ic-related-grid">
            <Link href={`/${locale}/publications`}><strong>RPG Bookstore</strong><small>Practitioner publications and editable tools</small></Link>
            <Link href={`/${locale}/pricing?tab=training`}><strong>RPG Academy</strong><small>Training and scenario-based practice</small></Link>
            <Link href={`/${locale}/ai-tools`}><strong>RPG Intelligence</strong><small>Management system and assurance workspaces</small></Link>
          </div>
        </div>
      </section>

      <section className="ic-subscribe" aria-labelledby="insights-signup-title">
        <div className="ic-wrap">
          <div>
            <h2 id="insights-signup-title">Get RPG Insights in your inbox</h2>
            <p>Practical guidance on standards, auditing and assurance.</p>
          </div>
          <NewsletterSignup locale={locale} source="insights" />
        </div>
      </section>

      <dialog className="ic-share-dialog" ref={dialog} aria-labelledby="insights-share-title">
        <div className="ic-dialog-head">
          <h2 id="insights-share-title">Share this edition</h2>
          <form method="dialog"><button className="ic-button ic-secondary" type="submit">Close</button></form>
        </div>
        {shared && <>
          <p>{shared.title}</p>
          <a className="ic-shared-link" href={shared.url}>{shared.url}</a>
          <button className="ic-button" type="button" onClick={copyLink}>Copy link</button>
          <p role="status">{copyMessage}</p>
        </>}
      </dialog>
    </main>
  );
}
