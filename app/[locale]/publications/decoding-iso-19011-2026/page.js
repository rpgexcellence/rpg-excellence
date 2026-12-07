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
      <img src={product.image} alt="Decoding ISO 19011:2026 front cover" width="252" height="326" />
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
      <h2 id="guide-description">Go beyond compliance. Deliver effective, risk-based audits that drive business performance and continual improvement.</h2>
      <p><em>Decoding ISO 19011:2026 – A Practical Guide to the Updated Guidelines for Auditing Management Systems</em> is a professional practitioner’s handbook designed to help auditors, audit programme managers and organisations understand and apply the updated international auditing guidelines.</p>
      <p>Moving beyond theoretical interpretation, this guide translates ISO 19011:2026 into practical, actionable insights, supporting the development of effective audit programmes, auditor competence and value-adding assurance processes.</p>
      <h3>What you will gain from this book:</h3>
      <ul>
        <li>Understanding the key updates introduced in ISO 19011:2026.</li>
        <li>Practical interpretation of auditing principles and guidelines.</li>
        <li>Establishing and managing risk-based audit programmes.</li>
        <li>Planning, conducting, reporting and following up on audits.</li>
        <li>Developing auditor competence, professional judgement and ethical behaviour.</li>
        <li>Applying effective interviewing, evidence gathering and sampling techniques.</li>
        <li>Strengthening audit findings, corrective actions and effectiveness verification.</li>
        <li>Supporting integrated management system audits and continual improvement.</li>
      </ul>
      <h3>Who should read this book?</h3>
      <ul>
        <li>Internal, external and lead auditors.</li>
        <li>Audit programme managers.</li>
        <li>Quality, Health, Safety and Environmental professionals.</li>
        <li>Management system consultants.</li>
        <li>Risk, compliance and assurance professionals.</li>
        <li>Business leaders responsible for governance and organisational performance.</li>
      </ul>
      <p>Applicable across ISO 9001, ISO 14001, ISO 45001, ISO 27001, ISO 22301 and other management systems, this guide supports organisations seeking to transform auditing from a compliance exercise into a strategic business improvement tool.</p>
      <p><strong>Audit with confidence. Strengthen organisational assurance. Deliver measurable value.</strong></p>
      <p>Published by RPG Excellence.</p>
      <p className={styles.globalGuideClosingNote}>An independent practitioner’s guide that complements, rather than replaces, the official ISO 19011:2026 standard.</p>
    </section>
  </div></main></PageShell>;
}
