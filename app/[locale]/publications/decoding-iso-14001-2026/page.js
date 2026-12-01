import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import PublicationPurchaseButton from "../../../../components/PublicationPurchaseButton";
import { locales } from "../../../../lib/i18n";
import { createClient } from "../../../../lib/supabase/server";
import { isPlatformOwner } from "../../../../lib/portal-admin-access";
import { ISO14001_CODE, ISO14001_PUBLICATION as product } from "../../../../lib/iso14001-publication.mjs";
import { iso14001BundleIsReady } from "../../../../lib/iso14001-publication-storage";
import styles from "../publications.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: product.name + " and Excel Toolkit | RPG Excellence",
  description: product.description,
  alternates: { canonical: "/en/publications/decoding-iso-14001-2026" },
  openGraph: { title: product.name, description: product.description, images: [product.image] },
  referrer: "no-referrer",
};

const download = "/api/publications/iso-14001-2026/download";
const downloads = [
  ["guide", "Download guide PDF"],
  ["toolkit", "Download Excel toolkit"],
  ["posters", "Download workshop posters"],
];
const price = "£" + (product.unitAmount / 100).toFixed(2);

function downloadURL(asset, sessionId) {
  const params = new URLSearchParams({ asset });
  if (sessionId) params.set("session_id", sessionId);
  return download + "?" + params;
}

export default async function Page({ params, searchParams }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  const query = await searchParams;
  const supabase = await createClient();
  const [{ data: { user }, error }, ready] = await Promise.all([
    supabase.auth.getUser(), iso14001BundleIsReady(),
  ]);
  const authenticated = !error && Boolean(user?.id);
  const owner = authenticated && isPlatformOwner(user);
  const sessionId = typeof query?.session_id === "string" && /^cs_(test|live)_[a-zA-Z0-9]+$/.test(query.session_id)
    ? query.session_id : null;
  const returnPath = "/" + locale + "/publications/" + product.slug;

  return <PageShell locale={locale}><main className="simplePage"><div className="simpleInner" style={{ maxWidth: 1100 }}>
    <Link href={`/${locale}/publications#environmental-management`}>All publications</Link>
    <section className={styles.globalGuideHero} aria-labelledby="iso14001-title">
      <div>
        <p className={styles.globalGuideEyebrow}>RPG Excellence · Practitioner series</p>
        <h1 id="iso14001-title">{product.name}</h1>
        <p className={styles.globalGuideSubtitle}>{product.subtitle}</p>
        <p>RPG Excellence · Revision {product.revision}</p>
        <p>Follow environmental obligations from the initial decision through operating controls, audit evidence and verified improvement.</p>
      </div>
      <img className={styles.environmentalGuidePoster} src={product.image}
        alt="Decoding ISO 14001:2026 launch poster, featuring an environmental auditor at a manufacturing site" width="1150" height="602" />
    </section>
    <h2>Decoding ISO 14001:2026 Guide and Excel Toolkit</h2>
    <p><strong style={{ fontSize: 24 }}>{price}</strong> · One-time purchase · {product.pages}-page PDF and editable Excel workbook · English</p>
    <p>Includes {product.posterCount} workshop posters in a separate printable PDF. No platform subscription is required.</p>
    {!ready ? <p role="status">This publication is temporarily unavailable.</p> :
      owner || (authenticated && sessionId) ? <section aria-label="Publication downloads">
        <p>{owner ? "Your account has complimentary access to all three downloads." : "Downloads are available after payment verification. Keep this confirmation link for future access."}</p>
        <div className={styles.actions}>
          {downloads.map(([asset, label]) => <a key={asset} className="button"
            href={downloadURL(asset, owner ? null : sessionId)}>{label}</a>)}
        </div>
      </section> : sessionId ? <Link className="button" href={"/portal/login?next=" + encodeURIComponent(returnPath + "?session_id=" + sessionId)}>Sign in to access your purchase</Link> :
      <><p>Sign in to buy and access your files.</p><PublicationPurchaseButton publication={ISO14001_CODE} label="Buy guide, toolkit and posters" /></>}
    {query?.checkout === "cancelled" && <p role="status">Checkout was cancelled. You can return when you are ready.</p>}
    <div className={styles.globalGuideHighlights}>
      <section><h2>Understand the changes</h2><p>Use the 2015-to-2026 transition inventory and 90-day roadmap. Entries awaiting licensed-text comparison are identified.</p></section>
      <section><h2>Apply it to the work</h2><p>Use completed records for interested parties, aspects and impacts, compliance obligations and management of change.</p></section>
      <section><h2>Test the evidence</h2><p>Work through ten integrated cases and trace operating controls to compliance evaluation, internal audit and corrective-action effectiveness.</p></section>
    </div>
    <section className={styles.globalGuideDescription} aria-labelledby="iso14001-description">
      <h2 id="iso14001-description">Build an environmental management system you can test in practice</h2>
      <p>Follow Alder Engineering, a fictional manufacturer, as it identifies relevant interested parties and environmental impacts, assigns responsibilities and checks how well its controls work.</p>
      <h3>Inside the handbook</h3>
      <ul>
        <li>Clause-by-clause practitioner guidance and Annex A interpretation.</li>
        <li>Environmental significance scoring, override rules and separate organisational risk criteria.</li>
        <li>Compliance evaluation, lifecycle perspective, biodiversity, climate and environmental performance.</li>
        <li>Operational control, emergency preparedness, internal audit, management review and environmental RCA–8D.</li>
      </ul>
      <h3>Editable and printable companion resources</h3>
      <p>The Excel toolkit includes assessment and implementation worksheets. The printable poster pack has 15 clause-linked workshop resources.</p>
      <p className={styles.globalGuideClosingNote}>Independent practitioner guidance. Use an authorised copy of the applicable standard for the requirements.</p>
      <p><Link href={`/${locale}/iso-14001`}>Explore ISO 14001 at a glance</Link></p>
    </section>
  </div></main></PageShell>;
}
