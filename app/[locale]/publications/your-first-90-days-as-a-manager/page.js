import Link from "next/link";
import Stripe from "stripe";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { createClient } from "../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { getLeadershipFileAvailability } from "../../../../lib/leadership-publication-storage";
import { scenarioTrainingIsReady } from "../../../../lib/scenario-training-storage";
import {
  conversationsBook, leadershipBook, LEADERSHIP_EDITIONS, LEADERSHIP_COURSE, LEADERSHIP_COURSE_PATH,
  LEADERSHIP_COURSE_LISTING, getPurchasedLeadershipEdition,
} from "../../../../lib/leadership-publication.mjs";
import styles from "../publications.module.css";
import editionStyles from "./editions.module.css";
import cards from "../publication-editions.module.css";

const title = leadershipBook.title;
const canonical = "/en/publications/" + leadershipBook.slug;
const tagline = "Build trust. Lead with confidence. Deliver measurable results.";
const currency = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const fileLabels = { guide: "Download handbook PDF", conversations: "Download Difficult Conversations at Work PDF", toolkit: "Download editable Word toolkit", posters: "Download A4 posters" };
const inclusions = [
  "142-page professional leadership handbook", "16 comprehensive leadership chapters",
  "16 professional instructional posters", "22 completed management examples",
  "22 reusable practitioner templates", "13-week implementation programme",
  "Three leadership self-assessments", "Comprehensive Meridian Engineering Group workplace simulation",
];

export const dynamic = "force-dynamic";
export const metadata = {
  title: title + " | RPG Excellence",
  description: leadershipBook.desc,
  alternates: { canonical },
  openGraph: { title, description: leadershipBook.desc, images: [leadershipBook.image] },
  referrer: "no-referrer",
};

export default async function LeadershipPublication({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const sessionId = typeof query?.session_id === "string" && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const supabase = await createClient();
  const [{ data: { user }, error }, files, trainingReady] = await Promise.all([
    supabase.auth.getUser(), getLeadershipFileAvailability(LEADERSHIP_EDITIONS.at(-1).files), scenarioTrainingIsReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const complimentary = authenticated && isPlatformOwner(user);
  let owned = complimentary ? LEADERSHIP_EDITIONS.at(-1) : null;
  let accessError = false;
  if (authenticated && !complimentary) {
    try {
      owned = await getPurchasedLeadershipEdition(new Stripe(process.env.STRIPE_SECRET_KEY), user.id, sessionId);
    } catch {
      accessError = true;
    }
  }
  const path = `/${locale}/publications/${leadershipBook.slug}`;
  const purchaseQuery = sessionId ? "?session_id=" + encodeURIComponent(sessionId) : "";

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1100 }}>
    <Link href={`/${locale}/publications#leadership`}>Leadership publications</Link>
    <section className={styles.globalGuideHero} aria-labelledby="leadership-title">
      <div>
        <p className={styles.globalGuideEyebrow}>RPG Excellence · Leadership Series 01 · First Edition 2026</p>
        <h1 id="leadership-title">{title}</h1>
        <p className={styles.globalGuideSubtitle}>{tagline}</p>
        <p>Transform your transition into management with the RPG 90 Leadership Roadmap, a structured, practical methodology designed to help managers succeed during their first 90 days and beyond.</p>
        <a href="#choose-edition" className="button">Choose your edition</a>
      </div>
      <img src={leadershipBook.image} alt={title + " book cover"} width="252" height="326" />
    </section>
    {owned && <section className={editionStyles.access} aria-label="Publication downloads">
      <h2>Your downloads</h2>
      <p>{complimentary ? "Your account has complimentary access." : `Your ${owned.label} is ready.`}</p>
      <div className={styles.actions}>
        {owned.files.filter(kind => files[kind]).map(kind => <a className="button" key={kind}
          href={`/api/publications/${leadershipBook.slug}/download?${new URLSearchParams({ file: kind, ...(sessionId ? { session_id: sessionId } : {}) })}`}>{fileLabels[kind]}</a>)}
        {owned.training && trainingReady && <Link href={LEADERSHIP_COURSE_PATH + purchaseQuery} className="button">Open {LEADERSHIP_COURSE}</Link>}
      </div>
      {(!owned.files.every(kind => files[kind]) || owned.training && !trainingReady) && <p role="status">Some items are temporarily unavailable.</p>}
    </section>}
    {sessionId && !authenticated && <Link className="button" href={"/portal/login?next=" + encodeURIComponent(path + purchaseQuery)}>Sign in to access your purchase</Link>}
    {authenticated && sessionId && !owned && !accessError && <p role="status">Payment has yet to be verified for this account. Refresh after checkout or contact info@rpgexcellence.com.</p>}
    {accessError && <p role="status">We couldn’t verify your purchases right now. Please refresh the page to try again.</p>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled.</p>}

    <section id="choose-edition" aria-labelledby="editions-title">
      <h2 id="editions-title">Choose your edition</h2>
      <div className={`${cards.grid} ${cards.four}`}>
        {LEADERSHIP_EDITIONS.map(edition => {
          const ready = edition.files.every(file => files[file]) && (!edition.training || trainingReady);
          return <article key={edition.code} className={cards.card}>
            <div className={`${cards.cardArt} ${edition.files.includes("conversations") ? cards.completeArt : ""}`} aria-hidden="true">
              <img src={leadershipBook.image} alt="" loading="lazy" />
              {edition.files.includes("conversations") && <img src={conversationsBook.image} alt="" loading="lazy" />}
              {edition.files.includes("toolkit") && <div className={cards.toolkitArt}><strong>Practitioner toolkit</strong><span>Word tools</span><span>A4 posters</span></div>}
              {edition.training && <div className={cards.trainingArt}><img src="/training-portraits/coach.webp" alt="" loading="lazy" /><span>{LEADERSHIP_COURSE}</span></div>}
            </div>
            <h3>{edition.label}</h3>
            <p className={cards.price}>{currency.format(edition.unitAmount / 100)}</p>
            <ul>
              <li>{edition.files.includes("conversations") ? "Your First 90 Days as a Manager PDF" : "142-page handbook PDF with embedded posters and reusable practitioner templates"}</li>
              {edition.files.includes("conversations") && <li>Difficult Conversations at Work PDF</li>}
              {edition.files.includes("toolkit") && <li>22 editable Word practitioner tools</li>}
              {edition.files.includes("posters") && <li>16 separate printable A4 posters</li>}
              {edition.training && <li><Link href={`/${locale}${LEADERSHIP_COURSE_LISTING}`}>{LEADERSHIP_COURSE} training</Link></li>}
            </ul>
            <div className={cards.buy}>
              {owned && owned.rank >= edition.rank ? <strong>Available in your downloads</strong>
                : accessError || !ready ? <p role="status">Temporarily unavailable</p>
                : <PublicationPurchaseButton publication={edition.code} label={"Buy " + edition.label} />}
            </div>
          </article>;
        })}
      </div>
      <p>One-time purchase. Sign in to your RPG account to buy and access your files.</p>
    </section>

    <section className={styles.globalGuideDescription} aria-labelledby="roadmap-title">
      <h2 id="roadmap-title">The RPG 90 Leadership Roadmap</h2>
      <p>Developed by RPG Excellence, this professional handbook connects people leadership, operational performance, governance and continuous improvement through three powerful stages.</p>
      <ul>
        <li><strong>Understand — Days 1–30</strong> · Establish credibility, diagnose challenges and understand your team.</li>
        <li><strong>Align — Days 31–60</strong> · Set priorities, develop people and establish effective management practices.</li>
        <li><strong>Deliver — Days 61–90</strong> · Implement improvements, measure effectiveness and demonstrate sustainable results.</li>
      </ul>
      <h3>What’s included in the handbook</h3>
      <ul>{inclusions.map(item => <li key={item}>{item}.</li>)}</ul>
      <p>Designed for newly appointed managers, aspiring leaders, technical specialists, supervisors and experienced professionals seeking to strengthen their management effectiveness.</p>
      <p>Use the roadmap and practitioner tools to put leadership principles into practice and measure the results.</p>
      <p><strong>Your leadership journey starts here.</strong></p>
    </section>
  </div></main></PageShell>;
}
