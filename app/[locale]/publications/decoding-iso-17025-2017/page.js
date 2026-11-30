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
