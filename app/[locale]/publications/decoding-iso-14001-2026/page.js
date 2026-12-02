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
      <h2 id="iso14001-description">Can you show that your environmental controls work when a process changes, a limit is exceeded or an auditor asks for evidence?</h2>
      <p><em>Decoding ISO 14001:2026</em> is a practical handbook for implementing, auditing and improving an environmental management system. Across 128 pages, it connects the requirements of the standard to the decisions people make every day, the controls they rely on and the evidence they use to judge whether those controls are effective.</p>
      <p>Follow <strong>Alder Engineering</strong>, a fictional manufacturer, through ten worked cases. In one example, a laboratory result shows suspended solids at 125 mg/L against a fictional discharge limit of 100 mg/L. The shift lead holds the release. The environmental team evaluates the obligation and checks whether notification is required. The investigation traces the failure to a gap in change approval, and the team must decide what evidence is sufficient to close the action. The case shows how a single result can be traced through operational control, compliance evaluation, corrective action and management review.</p>
      <h3>What you’ll learn to do</h3>
      <ul>
        <li><strong>Identify environmental aspects and assess significance.</strong> Trace activities to their impacts and affected receptors. Use worked scoring examples and override rules to understand why a low residual score can still require attention.</li>
        <li><strong>Turn obligations into operating decisions.</strong> Use worked records to assess which legal, contractual and adopted requirements apply, assign responsibility and define the evidence needed to evaluate compliance.</li>
        <li><strong>Manage change and prevent unintended impacts.</strong> Examine a proposed material substitution for its effects on air emissions, water, waste and upstream or downstream activities. Set criteria for approving the change and checking the outcome after implementation.</li>
        <li><strong>Measure performance that leadership can act on.</strong> Work through examples involving water, waste, energy and greenhouse gas emissions. See how total electricity use can fall while energy use per unit increases, and what that means for management review.</li>
        <li><strong>Audit what happens in practice.</strong> Follow evidence from the source requirement to the control in use, the person responsible and the action taken when it fails. Use worked examples to distinguish immediate correction from corrective action and plan a verification period that reflects how the operation actually runs.</li>
      </ul>
      <h3>Inside the handbook</h3>
      <p>The book covers Clauses 4–10 and includes Annex A commentary, a <strong>2015-to-2026 transition inventory</strong>, a <strong>90-day implementation roadmap</strong> and <strong>15 workshop posters</strong>. Completed examples cover interested parties, aspects and impacts, compliance evaluation, management of change, emergency exercises and environmental incident investigation. Technical chapters explore the life-cycle perspective, climate, biodiversity, water, wastewater and circularity. Guidance for different sectors and jurisdictions helps readers adapt the methods to their own sites and obligations.</p>
      <h3>Who it’s for</h3>
      <p>Environmental managers and QHSE professionals can use it to build or strengthen an existing system. Internal and lead auditors can use the cases to plan evidence trails and challenge the effectiveness of controls. Consultants, site leaders and implementation teams can use the roadmap and posters to brief colleagues, assign actions and prepare for the transition.</p>
      <p className={styles.globalGuideClosingNote}>Published by <strong>RPG Excellence</strong>, this independent practitioner guide is designed for use alongside an authorised copy of the standard. The transition inventory identifies entries that still await comparison against licensed copies of both editions.</p>
    </section>
  </div></main></PageShell>;
}
