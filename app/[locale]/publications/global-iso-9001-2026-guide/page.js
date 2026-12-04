import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { createClient } from "../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { GLOBAL_ISO9001_CODE, GLOBAL_ISO9001_PUBLICATION as product } from "../../../../lib/global-iso9001-publication.mjs";
import { globalIso9001FilesAreReady, globalIso9001PostersAreReady } from "../../../../lib/global-iso9001-publication-storage";
import styles from "../publications.module.css";

const price = "£" + (product.unitAmount / 100).toFixed(2);
const download = "/api/publications/" + product.slug + "/download";
export const dynamic = "force-dynamic";
export const metadata = {
  alternates: { canonical: "/en/publications/global-iso-9001-2026-guide" },
  title: product.name + " and Excel Toolkit | RPG Excellence",
  description: product.description,
  openGraph: { title: product.name + " and Excel Toolkit", description: product.description, images: [product.image] },
  referrer: "no-referrer",
};

function downloadUrl(asset, sessionId) {
  const params = new URLSearchParams({ asset });
  if (sessionId) params.set("session_id", sessionId);
  return download + "?" + params;
}

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const supabase = await createClient();
  const [{ data: { user }, error }, ready, postersReady] = await Promise.all([
    supabase.auth.getUser(), globalIso9001FilesAreReady(), globalIso9001PostersAreReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const owner = authenticated && isPlatformOwner(user);
  const sessionId = typeof query?.session_id === "string" && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const returnPath = "/" + locale + "/publications/" + product.slug;

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1100 }}>
    <Link href={`/${locale}/publications#global-iso-9001-guide`}>All publications</Link>
    <section className={styles.globalGuideHero} aria-labelledby="guide-title">
      <div>
        <p className={styles.globalGuideEyebrow}>RPG Excellence · Practitioner series</p>
        <h1 id="guide-title">{product.name}</h1>
        <p className={styles.globalGuideSubtitle}>{product.subtitle}</p>
        <p>By Rafal Pereszczako · Revision 3.1</p>
        <p>Follow requirements through operational decisions, audit evidence and corrective-action effectiveness.</p>
      </div>
      <img src={product.image} alt="Front cover of the Global ISO 9001:2026 Guide" width="252" height="326" />
    </section>
    <h2>Global ISO 9001:2026 Guide and Excel Toolkit</h2>
    <p><strong style={{ fontSize: 24 }}>{price}</strong> · One-time purchase · {product.pages}-page PDF and editable Excel workbook · English</p>
    <p>{postersReady ? "Includes the complete 28-poster workshop collection as a separate printable PDF." : "The guide includes seven workshop posters."} No platform subscription is required.</p>
    {!ready ? <p role="status">This publication is temporarily unavailable.</p> :
      owner || (authenticated && sessionId) ? <section aria-label="Publication downloads">
        <p>{owner ? (postersReady ? "Your account has complimentary access to all three downloads." : "Your account has complimentary access to the guide and toolkit.") : "Downloads are available after payment verification. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          <a className="button" href={downloadUrl("guide", owner ? null : sessionId)}>Download guide PDF</a>
          <a className="button" href={downloadUrl("toolkit", owner ? null : sessionId)}>Download Excel toolkit</a>
          {postersReady && <a className="button" href={downloadUrl("posters", owner ? null : sessionId)}>Download workshop posters</a>}
        </div>
      </section> : sessionId ? <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + "?session_id=" + sessionId)}>Sign in to access your purchase</Link> :
      <><p>Sign in to buy and access your files.</p><PublicationPurchaseButton publication={GLOBAL_ISO9001_CODE} label={postersReady ? "Buy guide, toolkit and posters" : "Buy guide and toolkit"} /></>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled. You can return when you are ready.</p>}
    <div className={styles.globalGuideHighlights}>
      <section><h2>Understand the changes</h2><p>A 2015-to-2026 transition inventory, an accreditation timetable and the RPG Requirement-to-Effectiveness Framework. Entries awaiting licensed-text verification are identified.</p></section>
      <section><h2>Apply it to the work</h2><p>Service and manufacturing case studies, a 90-day implementation roadmap and reusable worksheets that connect requirements to actual decisions.</p></section>
      <section><h2>Test the evidence</h2><p>112 audit questions, process and evidence registers, a transition crosswalk and a release tracker in the editable Excel toolkit.</p></section>
    </div>
    <section className={styles.globalGuideDescription} aria-labelledby="guide-description">
      <h2 id="guide-description">Go beyond ISO 9001 compliance. Build a quality management system that delivers measurable business results.</h2>
      <p>The <em>Global ISO 9001:2026 Guide — Implementation, Audit &amp; Improvement</em> is a comprehensive professional practitioner handbook designed to help organisations interpret, implement, audit and improve their quality management systems while preparing for the transition from ISO 9001:2015 to ISO 9001:2026.</p>
      <p>Developed by RPG Excellence, this 151-page publication bridges the gap between management system requirements and operational reality, connecting leadership decisions, process controls, objective evidence and measurable effectiveness.</p>

      <h3>More than a clause-by-clause guide</h3>
      <p>Unlike traditional implementation manuals that concentrate primarily on documentation and compliance, this publication focuses on how quality management systems operate in practice, how auditors evaluate their effectiveness and how organisations achieve sustainable improvement.</p>

      <h3>Inside this professional handbook:</h3>
      <ul>
        <li>Practical interpretation of ISO 9001:2026 Clauses 4–10.</li>
        <li>Structured transition guidance from ISO 9001:2015 to ISO 9001:2026.</li>
        <li>A detailed, 70-entry clause-level transition inventory with transparent verification classifications.</li>
        <li>Leadership accountability, quality culture and ethical behaviour.</li>
        <li>Risk and opportunity management.</li>
        <li>Operational planning, supplier assurance and change management.</li>
        <li>Performance evaluation, internal auditing and management review.</li>
        <li>Root cause analysis, corrective action and effectiveness verification.</li>
        <li>A structured 90-day implementation roadmap.</li>
        <li>Practical worksheets, worked records and implementation examples.</li>
        <li>Manufacturing, technical services and multinational case studies.</li>
        <li>Seven professional workshop posters.</li>
        <li>An extensive alphabetical index for quick professional reference.</li>
      </ul>

      <h3>Introducing the RPG Requirement-to-Effectiveness Framework</h3>
      <p>At the heart of this publication is a five-stage practitioner methodology developed by RPG Excellence:</p>
      <ol>
        <li>Establish the requirement.</li>
        <li>Identify the decision.</li>
        <li>Trace the evidence.</li>
        <li>Test effectiveness.</li>
        <li>Learn and follow through.</li>
      </ol>
      <p>Supported by the RPG Quality Culture Maturity Model and a structured approach to design, implementation and effectiveness evidence, this framework helps professionals move beyond procedural compliance towards meaningful operational assurance.</p>

      <h3>Who should read this book?</h3>
      <ul>
        <li>Quality directors and quality managers</li>
        <li>QHSE and integrated management system professionals</li>
        <li>Internal auditors and lead auditors</li>
        <li>ISO management system consultants</li>
        <li>Operational and manufacturing leaders</li>
        <li>Supplier quality professionals</li>
        <li>Business owners preparing for certification</li>
        <li>Organisations transitioning to ISO 9001:2026</li>
      </ul>

      <h3>Professional companion resources</h3>
      <p>The £39.99 bundle includes the editable Excel implementation toolkit with 112 audit questions, transition registers and practical implementation tools. {postersReady && "The bundle also includes the complete 28-poster collection as a separate printable PDF."}</p>

      <h3>About the author</h3>
      <p>Rafal Pereszczako is a global quality and QHSE leader with over 23 years of professional experience across management systems, operational assurance, auditing, certification programmes, governance and continuous improvement.</p>
      <p>Through RPG Excellence, he develops professional methodologies and practical resources that connect management system requirements with operational performance and sustainable business improvement.</p>

      <h3>An independent professional publication</h3>
      <p>This handbook provides independent practitioner guidance. It distinguishes implementation recommendations from normative requirements and identifies areas where further licensed-standard comparison is required. It is not a substitute for the official ISO standard.</p>

      <p><strong>Understand the requirements. Strengthen your decisions. Demonstrate effectiveness. Drive sustainable improvement.</strong></p>
      <p>RPG Excellence — Connecting requirements, decisions, evidence and effectiveness.</p>
      <p className={styles.globalGuideClosingNote}>The guide is independent practitioner commentary. Use an authorised copy of the applicable standard for the requirements.</p>
    </section>
  </div></main></PageShell>;
}
