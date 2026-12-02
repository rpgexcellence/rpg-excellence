import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { createClient } from "../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { getPublication } from "../../../../lib/publications.mjs";
import { iso17025BundleIsReady } from "../../../../lib/iso17025-publication-storage";
import styles from "../publications.module.css";

const code = "ISO17025-2017-GUIDE";
const product = getPublication(code);
const download = "/api/publications/iso-17025-2017/download";
const cover = "/images/publications/iso17025-revision-2-1.webp";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Decoding ISO/IEC 17025:2017 | RPG Excellence",
  description: "Independent practical handbook for testing and calibration laboratories. Work through laboratory competence, reliable results, and accreditation readiness.",
  alternates: { canonical: "/en/publications/decoding-iso-17025-2017" },
  referrer: "no-referrer",
};

const files = {
  guide: "Download handbook PDF",
  toolkit: "Download Excel toolkit",
  posters: "Download A3 workshop posters",
};

function downloadUrl(asset, sessionId) {
  const query = new URLSearchParams();
  if (asset) query.set("asset", asset);
  if (sessionId) query.set("session_id", sessionId);
  return query.size ? download + "?" + query : download;
}

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const supabase = await createClient();
  const [{ data: { user }, error }, ready] = await Promise.all([
    supabase.auth.getUser(), iso17025BundleIsReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const owner = authenticated && isPlatformOwner(user);
  const sessionId = typeof query?.session_id === "string" && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id)
    ? query.session_id : null;
  const returnPath = "/" + locale + "/publications/" + product.slug;
  const downloads = ready ? Object.entries(files) : [[null, files.guide]];
  const price = "£" + (product.unitAmount / 100).toFixed(2);

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1100 }}>
    <Link href={`/${locale}/publications#laboratory-competence`}>All publications</Link>
    <section className={styles.globalGuideHero} aria-labelledby="laboratory-guide-title">
      <div>
        <p className={styles.globalGuideEyebrow}>RPG Excellence · Decoding series</p>
        <h1 id="laboratory-guide-title">Decoding ISO/IEC 17025:2017</h1>
        <p className={styles.globalGuideSubtitle}>Laboratory competence, reliable results and accreditation readiness</p>
        {ready && <p>Revision 2.1 · Laboratory practitioner bundle</p>}
        <p>Follow one laboratory job from the customer request through raw measurements, uncertainty and authorised reporting.</p>
      </div>
      {ready && <img src={cover} alt="Front cover of Decoding ISO/IEC 17025:2017, Revision 2.1" width="520" height="735" />}
    </section>

    <section aria-labelledby="laboratory-downloads">
      <h2 id="laboratory-downloads">{ready ? "Handbook, Excel toolkit and workshop posters" : "Digital handbook"}</h2>
      <p><strong style={{ fontSize: 24 }}>{price}</strong> · One-time purchase · {ready ? "52-page handbook PDF, editable Excel workbook and ten printable A3 posters" : "52-page PDF"} · English</p>
      <p>No platform subscription is required.</p>
      {owner || (authenticated && sessionId) ? <>
        <p>{owner ? (ready ? "Your account has complimentary access to all three downloads." : "Your account has complimentary access to the handbook.") : "Your account and payment are verified when you download. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          {downloads.map(([asset, label]) => <a className="button" key={asset ?? "legacy"} href={downloadUrl(asset, owner ? null : sessionId)}>{label}</a>)}
        </div>
      </> : sessionId
        ? <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + "?session_id=" + sessionId)}>Sign in to access your purchase</Link>
        : <PublicationPurchaseButton publication={code} label={ready ? "Buy the practitioner bundle" : "Buy handbook PDF"} />}
      {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled.</p>}
    </section>

    <div className={styles.globalGuideHighlights}>
      <section><h2>Protect impartiality</h2><p>Use a scored risk register and test whether safeguards can withstand pressure to change or release a result.</p></section>
      <section><h2>Defend a technical decision</h2><p>Work through measurement uncertainty, decision rules and evidence behind a test report and calibration certificate.</p></section>
      <section><h2>Prepare for assessment</h2><p>Trace evidence across Clauses 1–8 and Annexes A and B, including competence, traceability, proficiency testing and internal audits.</p></section>
    </div>

    <section className={styles.globalGuideDescription} aria-labelledby="iso17025-description">
      <h2 id="iso17025-description">Can a reviewer trace your laboratory result back to the original data and explain why it was released?</h2>
      <p><em>Decoding ISO/IEC 17025:2017</em> is a practical handbook for testing and calibration laboratories and teams responsible for associated sampling. It follows the decisions that determine whether a result can be relied on, from confirming the customer’s request and the laboratory’s scope to reviewing technical evidence and authorising the report.</p>
      <p>In one worked case, a near-limit result prompts a production supervisor to ask the analyst to repeat the test and report the better value. The analyst preserves the original reading and places the job on hold. An authorised reviewer checks the raw data and the agreed conditions for repeating the test. The case shows how impartiality safeguards, technical records and a pre-agreed decision rule work together when there is pressure to release a result.</p>
      <h3>What you’ll learn to do</h3>
      <ul>
        <li><strong>Define the work and demonstrate competence.</strong> Review requests against the laboratory’s capability and accredited scope. Connect staff authorisations, environmental conditions, equipment checks and metrological traceability to the specific method, range and location.</li>
        <li><strong>Choose methods and retain evidence that can be reconstructed.</strong> Distinguish method verification from validation and see how sampling, item identification, handling, raw data and amendments contribute to a defensible technical record.</li>
        <li><strong>Evaluate uncertainty and apply decision rules.</strong> Work through a measurement uncertainty example and see how uncertainty affects the risk of an incorrect statement of conformity. Use a completed test report and calibration certificate to see how results and decisions are communicated.</li>
        <li><strong>Monitor the validity of results and respond to failures.</strong> Use control charts, proficiency testing and interlaboratory comparisons to detect problems. Follow an unsatisfactory comparison through investigation, impact assessment and the decision to resume affected work.</li>
        <li><strong>Audit a real job from request to release.</strong> Trace the evidence from contract review to the authorised report. Assess how the laboratory protects impartiality, confidentiality and data integrity, and how it handles complaints, nonconforming work and corrective action.</li>
      </ul>
      <h3>Inside the handbook</h3>
      <p>Revision 2.1 includes the <strong>RPG Laboratory Confidence Framework</strong>, clause-to-evidence maps, a <strong>90-day accreditation-readiness plan</strong> and <strong>ten workshop posters</strong>. Worked examples include an impartiality risk register, a measurement uncertainty model, a completed test report and calibration certificate, and a management review input and output matrix. An end-to-end case follows one job from initial request to authorised report. A separate readiness case shows what to check before extending the laboratory’s scope.</p>
      <h3>Who it’s for</h3>
      <p>Laboratory directors and technical managers can use it to review capability, authorisation and release controls. Quality managers and internal auditors can use the evidence maps to plan audits and trace reported results back to the original work. Laboratory staff and consultants can use the examples to discuss technical decisions, assess gaps and prepare for accreditation assessments.</p>
      <p className={styles.globalGuideClosingNote}>Published by <strong>RPG Excellence</strong>, this independent practitioner guide uses fictional examples and is designed for use alongside an authorised copy of ISO/IEC 17025:2017 and the current criteria for your laboratory’s scope.</p>
    </section>

    <section className={styles.globalGuideDescription}>
      <h2>What is included</h2>
      <p>The practitioner handbook is written for testing and calibration laboratories, technical managers, quality teams and auditors.</p>
      {ready && <ul>
        <li><strong>Handbook PDF.</strong> Follow the RPG Laboratory Confidence Framework with a reconstructable measurement record, a six-reading control chart and clause-to-evidence links.</li>
        <li><strong>Excel toolkit.</strong> Use the impartiality risk register and live heat maps, uncertainty budget, PT and ILC planner, and 100 audit questions.</li>
        <li><strong>A3 poster pack.</strong> Ten printable workshop posters with team exercises on impartiality, competence, traceability, conformity decisions and more.</li>
      </ul>}
      <p>Independent RPG Excellence commentary. Use an authorised copy of the standard and the applicable accreditation-body requirements.</p>
      <p><Link href={`/${locale}/publications`}>Browse all publications</Link> · <Link href={`/${locale}/insights/decoding-iso-17025-2017-publication`}>Read the publication newsletter</Link></p>
    </section>
  </div></main></PageShell>;
}
