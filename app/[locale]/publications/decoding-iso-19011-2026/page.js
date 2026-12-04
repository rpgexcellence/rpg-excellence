import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { ISO19011_CODE, ISO19011_PUBLICATION as product, hasIso19011ComplimentaryAccess } from "../../../../lib/iso19011-publication.mjs";
import { iso19011FileIsReady } from "../../../../lib/iso19011-publication-storage";
import { createClient } from "../../../../lib/supabase/server";
import styles from "../publications.module.css";

const price = "£" + (product.unitAmount / 100).toFixed(2);
const downloadPath = `/api/publications/${product.slug}/download`;

export const dynamic = "force-dynamic";
export const metadata = {
  alternates: { canonical: "/en/publications/decoding-iso-19011-2026" },
  title: product.name + " | Internal Auditor’s Guide | RPG Excellence",
  description: product.description,
  openGraph: { title: product.name, description: product.description, images: [product.image] },
  referrer: "no-referrer",
};

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const supabase = await createClient();
  const [{ data: { user }, error }, ready] = await Promise.all([
    supabase.auth.getUser(),
    iso19011FileIsReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const complimentary = authenticated && hasIso19011ComplimentaryAccess(user);
  const sessionId = typeof query?.session_id === "string" &&
    /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const returnPath = `/${locale}/publications/${product.slug}`;
  const purchaseQuery = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1100 }}>
    <Link href={`/${locale}/publications#internal-auditing`}>All publications</Link>
    <section className={styles.globalGuideHero} aria-labelledby="guide-title">
      <div>
        <p className={styles.globalGuideEyebrow}>RPG Excellence · Practitioner series</p>
        <h1 id="guide-title">{product.name}</h1>
        <p className={styles.globalGuideSubtitle}>{product.subtitle}</p>
        <p>By Rafal Pereszczako · First edition</p>
        <p>Plan an audit around the decisions that matter. Verify the evidence, report a defensible finding and check that the corrective action works.</p>
      </div>
      <img src={product.image} alt="Decoding ISO 19011:2026 title page" width="252" height="326" />
    </section>
    <h2>Internal Auditor’s Guide</h2>
    <p><strong style={{ fontSize: 24 }}>{price}</strong> · One-time purchase · {product.pages}-page PDF · English</p>
    <p>Includes ten reusable audit forms within the guide. No platform subscription is required.</p>
    {!ready ? <p role="status">This publication is temporarily unavailable.</p> :
      complimentary || (authenticated && sessionId) ? <section aria-label="Publication download">
        <p>{complimentary ? "Your account has complimentary access to this guide." : "Your download is subject to payment verification. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          <a className="button" href={downloadPath + (complimentary ? "" : purchaseQuery)}>Download guide PDF</a>
        </div>
      </section> : sessionId ?
      <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + purchaseQuery)}>Sign in to access your purchase</Link> :
      <><p>{authenticated ? "Buy the digital guide for this account." : "Sign in to buy and access your guide."}</p><PublicationPurchaseButton publication={ISO19011_CODE} label="Buy guide PDF" /></>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled. You can return when you are ready.</p>}
    <div className={styles.globalGuideHighlights}>
      <section><h2>Plan around risk</h2><p>Set programme priorities, protect auditor impartiality and choose methods that can answer the audit objective.</p></section>
      <section><h2>Verify the evidence</h2><p>Define the sample population, handle conflicting records and judge what on-site, remote and hybrid methods can verify.</p></section>
      <section><h2>Check that action works</h2><p>Write traceable findings and use agreed acceptance criteria to decide whether corrective action can be closed.</p></section>
    </div>
    <section className={styles.globalGuideDescription} aria-labelledby="guide-description">
      <h2 id="guide-description">Could another auditor reach your conclusion from the evidence you recorded?</h2>
      <p><em>Decoding ISO 19011:2026</em> follows an internal audit from programme planning through to verified corrective action. It explains how to choose what to audit, follow an operational decision through the records and report what the evidence supports. It also covers remote audit readiness, virtual locations and what to do when a chosen method cannot provide reliable evidence.</p>
      <p>In the Northbridge manufacturing case, an order’s current ERP status shows technical approval, yet the event history and carrier records show that two orders shipped first. The case follows the team as it expands the sample, reports the finding and verifies that the revised control prevents recurrence while valid urgent shipments can still go out on time. A completed audit report and verification record show how to document those decisions.</p>
      <h3>What you’ll learn to do</h3>
      <ul>
        <li><strong>Set the programme and prepare the audit.</strong> Prioritise exposure and change, define scope and criteria, and manage conflicts of interest and undue influence.</li>
        <li><strong>Collect and verify evidence.</strong> Choose samples that fit the objective, establish record provenance and explain limits to coverage.</li>
        <li><strong>Use remote and hybrid methods.</strong> Check access and evidence quality, protect records and arrange a fallback for essential audit trails.</li>
        <li><strong>Write findings people can act on.</strong> Link the applicable criterion, verified facts and exact gap. Explain disagreements and limitations clearly.</li>
        <li><strong>Verify effectiveness and evaluate competence.</strong> Set closure criteria and use observed auditor performance to make authorisation decisions.</li>
      </ul>
      <h3>Who it’s for</h3>
      <p>Internal auditors, audit team leaders, audit programme managers, QHSE and integrated management system teams, consultants and process owners. Worked examples span quality, environmental management, occupational health and safety, information security, business continuity and laboratory competence.</p>
      <h3>What’s included</h3>
      <p>The 72-page PDF includes the RPG Requirement-to-Effectiveness Framework, a manufacturing audit case, ten reusable forms and a clause finder and topic index. The forms cover planning, method readiness, sampling, evidence, moderation, reporting, verification and competence observation.</p>
      <h3>About the author</h3>
      <p>Rafal Pereszczako is a quality and QHSE leader with experience in management systems, internal audits and multi-site assurance and certification programmes.</p>
      <p className={styles.globalGuideClosingNote}>An independent RPG Excellence practitioner guide. Use an authorised copy of the applicable ISO standards and the agreed audit criteria.</p>
    </section>
  </div></main></PageShell>;
}
