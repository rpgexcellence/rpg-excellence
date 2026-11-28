import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { createClient } from "../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { GLOBAL_ISO9001_CODE, GLOBAL_ISO9001_PUBLICATION as product } from "../../../../lib/global-iso9001-publication.mjs";
import { globalIso9001FilesAreReady } from "../../../../lib/global-iso9001-publication-storage";
import styles from "../publications.module.css";

const price = "£" + (product.unitAmount / 100).toFixed(2);
const download = "/api/publications/" + product.slug + "/download";
export const dynamic = "force-dynamic";
export const metadata = {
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
  const [{ data: { user }, error }, ready] = await Promise.all([supabase.auth.getUser(), globalIso9001FilesAreReady()]);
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
    <p>The guide includes seven workshop posters. No platform subscription is required.</p>
    {!ready ? <p role="status">This publication is temporarily unavailable.</p> :
      owner || (authenticated && sessionId) ? <section aria-label="Publication downloads">
        <p>{owner ? "Your account has complimentary access to the guide and toolkit." : "Downloads are available after payment verification. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          <a className="button" href={downloadUrl("guide", owner ? null : sessionId)}>Download guide PDF</a>
          <a className="button" href={downloadUrl("toolkit", owner ? null : sessionId)}>Download Excel toolkit</a>
        </div>
      </section> : sessionId ? <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + "?session_id=" + sessionId)}>Sign in to access your purchase</Link> :
      <><p>Sign in to buy and access your files.</p><PublicationPurchaseButton publication={GLOBAL_ISO9001_CODE} label="Buy guide and toolkit" /></>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled. You can return when you are ready.</p>}
    <div className={styles.globalGuideDetails}>
      <section><h2>Understand the changes</h2><p>A 2015-to-2026 transition inventory, an accreditation timetable and the RPG Requirement-to-Effectiveness Framework. Entries awaiting licensed-text verification are identified.</p></section>
      <section><h2>Apply it to the work</h2><p>Service and manufacturing case studies, a 90-day implementation roadmap and reusable worksheets that connect requirements to actual decisions.</p></section>
      <section><h2>Test the evidence</h2><p>112 audit questions, process and evidence registers, a transition crosswalk and a release tracker in the editable Excel toolkit.</p></section>
    </div>
    <p>The guide is independent practitioner commentary. Use an authorised copy of the applicable standard for the requirements.</p>
  </div></main></PageShell>;
}
