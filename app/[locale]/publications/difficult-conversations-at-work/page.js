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
  CONVERSATIONS_EDITIONS, CONVERSATIONS_STORE, conversationsBook, getPurchasedLeadershipEdition,
  leadershipBook, LEADERSHIP_COURSE, LEADERSHIP_COURSE_LISTING, LEADERSHIP_COURSE_PATH,
} from "../../../../lib/leadership-publication.mjs";
import styles from "./editions.module.css";
import cards from "../publication-editions.module.css";

const title = conversationsBook.title;
const tagline = "The conversations you avoid today may become the problems you manage tomorrow.";
const hero = "/images/publications/difficult-conversations-campaign.webp";
const currency = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const fileLabels = { conversations: "Download Difficult Conversations at Work", guide: "Download Your First 90 Days as a Manager" };
const learning = [
  "Prepare for challenging conversations using evidence rather than assumptions.",
  "Manage underperformance, resistance and emotional reactions.",
  "Communicate assertively without becoming aggressive.",
  "Resolve workplace conflict and rebuild professional trust.",
  "Challenge senior management constructively.",
  "Balance psychological safety with individual accountability.",
  "Recognise when informal intervention or formal escalation is appropriate.",
  "Verify conversation outcomes and leadership effectiveness.",
];
const contents = [
  "180 pages of illustrated professional guidance.",
  "16 comprehensive chapters.",
  "48 worked conversations.",
  "16 professional instructional posters.",
  "24 practitioner tools with completed examples.",
  "24 reusable working templates.",
  "Eight interconnected workplace simulation episodes.",
  "Four cross-industry case studies.",
  "Three competency assessments.",
  "A structured 30-day leadership development programme.",
];

export const dynamic = "force-dynamic";
export const metadata = {
  title: title + " | RPG Excellence",
  description: conversationsBook.desc,
  alternates: { canonical: "/en/publications/" + conversationsBook.slug },
  openGraph: { title, description: conversationsBook.desc, images: [hero] },
  referrer: "no-referrer",
};

export default async function ConversationsPublication({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const sessionId = typeof query?.session_id === "string" && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const supabase = await createClient();
  const [{ data: { user }, error }, files, trainingReady] = await Promise.all([
    supabase.auth.getUser(), getLeadershipFileAvailability(["conversations", "guide"]), scenarioTrainingIsReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const complimentary = authenticated && isPlatformOwner(user);
  let owned = complimentary ? CONVERSATIONS_EDITIONS.at(-1) : null;
  let accessError = false;
  if (authenticated && !complimentary) {
    try {
      owned = await getPurchasedLeadershipEdition(new Stripe(process.env.STRIPE_SECRET_KEY), user.id, sessionId, CONVERSATIONS_STORE);
    } catch {
      accessError = true;
    }
  }
  const path = `/${locale}/publications/${conversationsBook.slug}`;
  const purchaseQuery = sessionId ? "?session_id=" + encodeURIComponent(sessionId) : "";

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1120 }}>
    <Link href={`/${locale}/publications#leadership`}>Leadership publications</Link>
    <header className={styles.hero}>
      <img src={hero} width="1672" height="941" alt="" fetchPriority="high" />
      <div>
        <p className={styles.series}>RPG Excellence · Leadership Series 03 · First Edition 2026</p>
        <h1>{title}</h1>
        <p>An Illustrated Practitioner Handbook</p>
        <a href="#choose-edition" className="button">Choose an edition</a>
        <Link href={`/${locale}/insights/difficult-conversations-at-work`} className={styles.newsletterLink}>Read the illustrated RPG Insights newsletter →</Link>
      </div>
    </header>

    {owned && <section className={styles.access} aria-labelledby="downloads-title">
      <h2 id="downloads-title">Your downloads and training</h2>
      {complimentary && <p>Your account has complimentary access.</p>}
      <div className={styles.actions}>
        {owned.files.filter(kind => files[kind]).map(kind => <a className="button" key={kind}
          href={`/api/publications/${conversationsBook.slug}/download?${new URLSearchParams({ file: kind, ...(sessionId ? { session_id: sessionId } : {}) })}`}>{fileLabels[kind]}</a>)}
        {owned.training && trainingReady && <Link href={LEADERSHIP_COURSE_PATH + purchaseQuery} className="button">Open {LEADERSHIP_COURSE}</Link>}
      </div>
      {(!owned.files.every(kind => files[kind]) || (owned.training && !trainingReady)) && <p role="status">Some items are temporarily unavailable.</p>}
    </section>}
    {sessionId && !authenticated && <Link className="button" href={"/portal/login?next=" + encodeURIComponent(path + purchaseQuery)}>Sign in to access your purchase</Link>}
    {authenticated && sessionId && !owned && !accessError && <p role="status">Payment has yet to be verified for this account. Refresh after checkout or contact info@rpgexcellence.com.</p>}
    {accessError && <p role="status">We couldn’t verify your purchases right now. Please refresh and try again.</p>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled.</p>}

    <section id="choose-edition" className={styles.section} aria-labelledby="editions-title">
      <h2 id="editions-title">Choose your edition</h2>
      <div className={cards.grid}>
        {[CONVERSATIONS_EDITIONS[1], CONVERSATIONS_EDITIONS[0], CONVERSATIONS_EDITIONS[2]].map(edition => {
          const ready = edition.files.every(file => files[file]) && (!edition.training || trainingReady);
          return <article key={edition.code} className={cards.card}>
            <div className={cards.cardArt} aria-hidden="true">
              <img src={conversationsBook.image} alt="" width="340" height="440" loading="lazy" />
              {edition.files.includes("guide") && <img src={leadershipBook.image} alt="" loading="lazy" />}
              {edition.training && <div className={cards.trainingArt}><img src="/training-portraits/coach.webp" alt="" loading="lazy" /><span>Elevate Leadership</span></div>}
            </div>
            <h3>{edition.label}</h3>
            <p className={cards.price}>{currency.format(edition.unitAmount / 100)}</p>
            <ul>
              <li>Difficult Conversations at Work PDF</li>
              {edition.files.includes("guide") && <li>Your First 90 Days as a Manager PDF</li>}
              {edition.training ? <li><Link href={`/${locale}${LEADERSHIP_COURSE_LISTING}`}>Elevate Leadership training</Link></li>
                : <li>Instructional posters and reusable templates inside the handbook</li>}
            </ul>
            <div className={cards.buy}>
              {owned && owned.rank >= edition.rank ? <strong>Available in your account</strong>
                : accessError || !ready ? <p role="status">Temporarily unavailable</p>
                : <PublicationPurchaseButton publication={edition.code} label="Buy this edition" />}
            </div>
          </article>;
        })}
      </div>
      <p>One-time purchase. Sign in to your RPG account to buy and access your edition.</p>
    </section>

    <section className={styles.section} aria-labelledby="description-title">
      <h2 id="description-title">{tagline}</h2>
      <p>Effective leadership is not about avoiding conflict or winning arguments. It is about communicating with confidence, managing disagreement, maintaining professional integrity and achieving sustainable results — particularly when conversations become uncomfortable.</p>
      <p><strong>Difficult Conversations at Work — An Illustrated Practitioner Handbook</strong> is a comprehensive, practical guide designed to help managers and professionals navigate challenging workplace situations with confidence, emotional intelligence and fair accountability.</p>
      <p>Developed by RPG Excellence, this publication goes beyond traditional communication theory, combining realistic workplace scenarios, structured conversation techniques, practical tools and measurable leadership development.</p>
      <div className={styles.detailGrid}>
        <div><h3>What you will learn</h3><ul>{learning.map(item => <li key={item}>{item}</li>)}</ul></div>
        <div><h3>More than a leadership book</h3><ul>{contents.map(item => <li key={item}>{item}</li>)}</ul></div>
      </div>
      <p>Follow the fictional Meridian Engineering Group through realistic management challenges, competing priorities, ethical dilemmas and complex workplace decisions.</p>
      <p>Ideal for new and experienced managers, supervisors, executives, HR professionals, QHSE leaders and organisations developing their leadership capabilities.</p>
      <p><strong>Prepare with confidence. Handle disagreement professionally. Verify the outcome.</strong></p>
    </section>
  </div></main></PageShell>;
}
