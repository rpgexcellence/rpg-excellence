import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { ISO45001_CODE, ISO45001_PUBLICATION as product } from "../../../../lib/iso45001-publication.mjs";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { getIso45001FileAvailability } from "../../../../lib/iso45001-publication-storage";
import { createClient } from "../../../../lib/supabase/server";
import styles from "../publications.module.css";

const price = "£" + (product.unitAmount / 100).toFixed(2);
const downloadLabels = {
  guide: "Download handbook PDF",
  toolkit: "Download Excel toolkit",
  posters: "Download workshop posters",
};
const downloadPath = `/api/publications/${product.slug}/download`;

export const dynamic = "force-dynamic";
export const metadata = {
  alternates: { canonical: "/en/publications/decoding-iso-45001" },
  title: product.name + " | Occupational Health and Safety Handbook | RPG Excellence",
  description: product.description,
  openGraph: { title: product.name, description: product.description, images: [product.image] },
  referrer: "no-referrer",
};

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const supabase = await createClient();
  const [{ data: { user }, error }, availableFiles] = await Promise.all([
    supabase.auth.getUser(),
    getIso45001FileAvailability(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const complimentary = authenticated && isPlatformOwner(user);
  const sessionId = typeof query?.session_id === "string" &&
    /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const returnPath = `/${locale}/publications/${product.slug}`;
  const purchaseQuery = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";

  const availableDownloads = Object.entries(downloadLabels).filter(([kind]) => availableFiles[kind]);
  const bundleReady = availableDownloads.length === Object.keys(downloadLabels).length;

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1100 }}>
    <Link href={`/${locale}/publications#iso-45001`}>All publications</Link>
    <section className={styles.globalGuideHero} aria-labelledby="guide-title">
      <div>
        <p className={styles.globalGuideEyebrow}>RPG Excellence · Practitioner series</p>
        <h1 id="guide-title">{product.name}</h1>
        <p className={styles.globalGuideSubtitle}>{product.subtitle}</p>
        <p>By Rafal Pereszczako · Second edition · Revision 2.1</p>
        <p>Turn ISO 45001 requirements into decisions that workers, managers and auditors can verify.</p>
      </div>
      <img src={product.image} alt="Decoding ISO 45001 book cover" width="252" height="326" />
    </section>
    <h2>Occupational Health and Safety Handbook</h2>
    <p><strong style={{ fontSize: 24 }}>{price}</strong> · One-time purchase · {product.pages}-page PDF · English</p>
    <p>Includes the editable Excel toolkit and eight printable A4 workshop posters. Covers ISO 45001:2018 with Amendment 1:2024. No platform subscription is required.</p>
    {complimentary || (authenticated && sessionId) ? <section aria-label="Publication downloads">
        <p>{complimentary ? "Your account has complimentary access to this bundle." : "Downloads are subject to payment verification. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          {availableDownloads.map(([kind, label]) => {
            const params = new URLSearchParams(complimentary ? "" : purchaseQuery);
            params.set("file", kind);
            return <a key={kind} className="button" href={downloadPath + "?" + params}>{label}</a>;
          })}
        </div>
        {!bundleReady && <p role="status">{availableDownloads.length ? "Some downloads are temporarily unavailable." : "Downloads are temporarily unavailable."}</p>}
      </section> : sessionId ?
      <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + purchaseQuery)}>Sign in to access your purchase</Link> :
      !bundleReady ? <p role="status">This publication is temporarily unavailable.</p> :
      <><p>{authenticated ? "Buy the digital bundle for this account." : "Sign in to buy and access the bundle."}</p><PublicationPurchaseButton publication={ISO45001_CODE} label="Buy digital bundle" /></>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled. You can return when you are ready.</p>}
    <div className={styles.globalGuideHighlights}>
      <section><h2>Involve workers in decisions</h2><p>Use direct consultation, worker representatives and safety committees. Track issues raised, decisions taken and feedback given with a worked consultation dashboard.</p></section>
      <section><h2>Verify critical controls</h2><p>Identify what must work to prevent harm. Define what to check, who owns the check and what to do when a control fails.</p></section>
      <section><h2>Audit evidence and follow through</h2><p>Test whether practice matches the documented system and verify that corrective action has reduced the risk of recurrence.</p></section>
    </div>
    <section className={styles.globalGuideDescription} aria-labelledby="guide-description">
      <h2 id="guide-description">Build an ISO 45001 system that protects people when the work changes</h2>
      <p><em>Decoding ISO 45001</em> is an 80-page handbook for implementing, auditing and improving an occupational health and safety management system. This second edition explains ISO 45001:2018 and its 2024 climate action amendment through the decisions leaders, supervisors and workers make every day.</p>
      <p>Follow those decisions from the worksite to the boardroom. The handbook shows who needs to be involved, what evidence to keep and how to check whether a control still protects people when jobs, shifts or conditions change.</p>

      <h3>How the handbook works in practice</h3>
      <p>Start with a decision that could expose someone to harm. In the shutdown and restart case, the team works through who can authorise the restart, how to verify that critical controls are in place and what the incoming shift needs to know. Other worked examples follow a dust exposure concern across shifts and address psychosocial risk after restructuring.</p>

      <h3>Inside the handbook</h3>
      <ul>
        <li><strong>Context and leadership.</strong> Define what the system covers, assess whether climate change is relevant and make responsibilities and decision authority clear.</li>
        <li><strong>Worker consultation and participation.</strong> Choose when to consult directly and when to work through representatives or a safety committee. Use a worked dashboard to track issues, decisions, action owners and feedback to workers.</li>
        <li><strong>Risk and planning.</strong> Identify who may be exposed, consider legal and other requirements, and set objectives that address the risks people face.</li>
        <li><strong>Operational control and occupational health.</strong> Specify what critical controls must achieve and how to verify them. Apply the approach to contractors, permits, operational changes, emergencies and exposure concerns.</li>
        <li><strong>Performance, audits and improvement.</strong> Follow evidence from the worksite through internal audit, management review and corrective action. Decide what would show that an action has worked.</li>
        <li><strong>Implementation and certification readiness.</strong> Use the 90-day plan, evidence finder and documented information maps to judge what is in place and where further work is needed.</li>
      </ul>

      <h3>Who should read this book?</h3>
      <ul>
        <li>Health and safety leaders and practitioners building or improving an ISO 45001 system</li>
        <li>Site managers and supervisors who authorise work and oversee critical controls</li>
        <li>Worker representatives and safety committee members</li>
        <li>Internal auditors, consultants and teams preparing for certification</li>
      </ul>

      <h3>What you receive</h3>
      <p>The {price} purchase includes three downloads.</p>
      <ul>
        <li><strong>Handbook PDF.</strong> The 80-page English second edition, with worked examples and reference material.</li>
        <li><strong>Editable Excel toolkit.</strong> A consultation dashboard and working registers for worker feedback, risk assessment, critical controls, audits and corrective actions.</li>
        <li><strong>Workshop posters PDF.</strong> Eight printable A4 posters for team briefings and workshops.</li>
      </ul>

      <h3>About the author</h3>
      <p>Rafal Pereszczako is a global quality and QHSE leader with experience in management systems, operational assurance, auditing and multi-site certification programmes.</p>
      <p className={styles.globalGuideClosingNote}>An independent RPG Excellence practitioner guide for use alongside an authorised copy of the standard.</p>
    </section>
  </div></main></PageShell>;
}
