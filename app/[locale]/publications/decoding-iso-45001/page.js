import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { ISO45001_CODE, ISO45001_PUBLICATION as product } from "../../../../lib/iso45001-publication.mjs";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { iso45001FileIsReady } from "../../../../lib/iso45001-publication-storage";
import { createClient } from "../../../../lib/supabase/server";
import styles from "../publications.module.css";

const price = "£" + (product.unitAmount / 100).toFixed(2);
const downloadPath = `/api/publications/${product.slug}/download`;

export const dynamic = "force-dynamic";
export const metadata = {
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
  const [{ data: { user }, error }, ready] = await Promise.all([
    supabase.auth.getUser(),
    iso45001FileIsReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const complimentary = authenticated && isPlatformOwner(user);
  const sessionId = typeof query?.session_id === "string" &&
    /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id) ? query.session_id : null;
  const returnPath = `/${locale}/publications/${product.slug}`;
  const purchaseQuery = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : "";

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
    <p>Covers ISO 45001:2018 with Amendment 1:2024. No platform subscription is required.</p>
    {!ready ? <p role="status">This publication is temporarily unavailable.</p> :
      complimentary || (authenticated && sessionId) ? <section aria-label="Publication download">
        <p>{complimentary ? "Your account has complimentary access to this guide." : "Your download is subject to payment verification. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          <a className="button" href={downloadPath + (complimentary ? "" : purchaseQuery)}>Download handbook PDF</a>
        </div>
      </section> : sessionId ?
      <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + purchaseQuery)}>Sign in to access your purchase</Link> :
      <><p>{authenticated ? "Buy the digital guide for this account." : "Sign in to buy and access your guide."}</p><PublicationPurchaseButton publication={ISO45001_CODE} label="Buy handbook PDF" /></>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled. You can return when you are ready.</p>}
    <div className={styles.globalGuideHighlights}>
      <section><h2>Involve workers in decisions</h2><p>Use direct consultation, worker representatives and safety committees. Track issues raised, decisions taken and feedback given with a worked consultation dashboard.</p></section>
      <section><h2>Verify critical controls</h2><p>Identify what must work to prevent harm. Define what to check, who owns the check and what to do when a control fails.</p></section>
      <section><h2>Audit evidence and follow through</h2><p>Test whether practice matches the documented system and verify that corrective action has reduced the risk of recurrence.</p></section>
    </div>
    <section className={styles.globalGuideDescription} aria-labelledby="guide-description">
      <h2 id="guide-description">Put the requirements to work</h2>
      <p>Follow worked examples on restarting after a shutdown, investigating dust exposure across shifts and addressing psychosocial risk after restructuring. Each example connects the decision to the people involved, the evidence to retain and the checks that show whether the action worked.</p>
      <h3>Who it’s for</h3>
      <p>Health and safety leaders, operational managers, worker representatives, internal auditors and teams implementing or improving an occupational health and safety management system.</p>
      <p className={styles.globalGuideClosingNote}>An independent RPG Excellence practitioner guide for use alongside an authorised copy of the standard.</p>
    </section>
  </div></main></PageShell>;
}
