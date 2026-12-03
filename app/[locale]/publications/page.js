import { ISO19011_PUBLICATION as auditGuide } from "../../../lib/iso19011-publication.mjs";
import { ISO14001_PUBLICATION as environmentalGuide } from "../../../lib/iso14001-publication.mjs";
import { GLOBAL_ISO9001_PUBLICATION as globalGuide } from "../../../lib/global-iso9001-publication.mjs";
import { CLAUSE_PUBLICATIONS } from "../../../lib/iso9001-clause-publications.mjs";
import QualityPerformancePublicationCard from "../../../components/QualityPerformancePublicationCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import { EIGHT_D_PUBLICATION as workbook } from "../../../lib/eight-d-publication.mjs";
import styles from "./publications.module.css";

export const metadata = {
  title: "ISO Guidance, Publications and Tools | RPG Excellence",
  description: "Browse RPG Excellence guidance, publications and tools by standard, including ISO 9001, ISO 14001, ISO 19011, ISO/IEC 17025, ISO/IEC 27001 and ISO/IEC 17024.",
};

const books = [
  { ...globalGuide, title: globalGuide.name, desc: globalGuide.description, price: "£" + (globalGuide.unitAmount / 100).toFixed(2), format: "PDF, Excel and workshop posters", portrait: true, anchor: "global-iso-9001-guide" },
  { ...workbook, title: workbook.name, desc: workbook.description, price: "£" + (workbook.unitAmount / 100).toFixed(2), pages: 32, format: "PDF workbook and colour posters", portrait: true },
  { ...auditGuide, title: auditGuide.name, desc: auditGuide.description, price: "£" + (auditGuide.unitAmount / 100).toFixed(2), portrait: true },
  { title: "Decoding Environmental Aspects", subtitle: "Climate, biodiversity and life cycle decisions", desc: "A practical environmental workbook with five reusable worksheets, a worked water-and-waste case and four guidance posters. Includes a separate printable poster PDF.", pages: 30, price: "£7.99", format: "PDF bundle", image: "/images/publications/environmental-aspects.png", slug: "decoding-environmental-aspects" },
  { title: "ISO 9001:2026 Technical Insights & Poster Collection", subtitle: "Collected published series · Clauses 4–10", desc: "Seven complete technical articles, seven chapter covers and 21 supporting posters. Reviewed collected edition with all articles and posters inside one PDF.", pages: 53, price: "£9.99", format: "PDF", slug: "iso-9001-2026-technical-insights" },
  { title: "Decoding ISO/IEC 17025:2017", subtitle: "Testing & Calibration Laboratories", desc: "Translate technical laboratory requirements into practical implementation: impartiality, competence, traceability, uncertainty, decision rules, result validity and audit evidence. Includes technical examples, templates and posters.", pages: 52, slug: "decoding-iso-17025-2017" },
  { title: "Decoding ISO 9001:2026", subtitle: "Quality Management", desc: "Understand requirements, test evidence and make stronger quality decisions. Clause-by-clause guidance, practical examples and Annex A interpretation.", pages: 33, slug: "decoding-iso-9001-2026" },
  { ...environmentalGuide, title: environmentalGuide.name, desc: environmentalGuide.description, price: "£" + (environmentalGuide.unitAmount / 100).toFixed(2), format: "PDF, Excel and workshop posters" },
];

const standards = [
  {
    id: "iso-9001",
    name: "ISO 9001",
    guidance: [["ISO 9001:2026 at a glance", "/iso-9001"]],
    tools: [["ISO 9001 gap assessment", "ISO 9001:2026"]],
    books: [globalGuide.slug, "decoding-iso-9001-2026", "iso-9001-2026-technical-insights"],
    previousAnchor: "iso-quality-management",
  },
  {
    id: "iso-14001",
    name: "ISO 14001",
    guidance: [["ISO 14001:2026 at a glance", "/iso-14001"]],
    tools: [["ISO 14001 gap assessment", "ISO 14001:2026"]],
    books: [environmentalGuide.slug, "decoding-environmental-aspects"],
    previousAnchor: "environmental-management",
  },
  {
    id: "iso-19011",
    name: "ISO 19011",
    guidance: [["ISO 19011:2026 at a glance", "/iso-19011"]],
    toolLinks: [
      ["Internal Audit workspace", "/portal/internal-audits"],
      ["Internal auditor training", "/internal-audit-training"],
    ],
    books: [auditGuide.slug],
    previousAnchor: "internal-auditing",
  },
  {
    id: "iso-17025",
    name: "ISO/IEC 17025",
    guidance: [["ISO/IEC 17025:2017 at a glance", "/iso-17025"]],
    tools: [["Laboratory readiness assessment", "ISO/IEC 17025:2017"]],
    books: ["decoding-iso-17025-2017"],
    previousAnchor: "laboratory-competence",
  },
  {
    id: "iso-27001",
    name: "ISO/IEC 27001",
    guidance: [["ISO/IEC 27001 at a glance", "/iso-27001"]],
    tools: [["ISO/IEC 27001 gap assessment", "ISO/IEC 27001:2022"]],
    toolLinks: [["Statement of Applicability", "/portal#standalone-soa"]],
  },
  {
    id: "iso-17024",
    name: "ISO/IEC 17024",
    guidance: [["ISO/IEC 17024:2026 readiness guidance", "/insights/iso-17024-readiness"]],
    tools: [["Certification of persons readiness assessment", "ISO/IEC 17024:2026"]],
  },
];

const compactGrid = `${styles.grid} ${styles.compactGrid}`;

function ResourceLinks({ locale, title, links }) {
  return <div className={styles.resourceLinkGroup}>
    <h3>{title}</h3>
    <ul>{links.map(([label, href]) => <li key={href}>
      <Link href={href.startsWith("/portal") ? href : `/${locale}${href}`}>{label}</Link>
    </li>)}</ul>
  </div>;
}

function LaboratoryGuideBanner() {
  return <div className={styles.laboratoryBanner} aria-hidden="true">
    <img className={styles.laboratoryBannerLogo} src="/rpg-excellence-logo.png" alt="" width="2172" height="724" loading="lazy" />
    <div className={styles.laboratoryBannerArt}>
      <span>Decoding ISO/IEC</span>
      <strong>17025:2017</strong>
      <span>Testing &amp; calibration</span>
    </div>
  </div>;
}

function BookCard({ locale, book }) {
  return <article id={book.anchor} className={styles.card}>
    {book.slug === "decoding-iso-17025-2017" ? <LaboratoryGuideBanner /> :
      book.image && <img className={book.portrait ? styles.cardCover : styles.cardImage} src={book.image} alt={book.title + " cover"} />}
    <div className={styles.cardText}>
      <h3>{book.title}</h3>
      {book.subtitle && <p>{book.subtitle}</p>}
      <p>{book.desc}</p>
      <p className={styles.cardPrice}><strong>{book.price || "£29.99"}</strong> · {book.pages} pages · {book.format || "PDF"}</p>
      <Link className="button" href={`/${locale}/publications/${book.slug}`}>View &amp; purchase</Link>
    </div>
  </article>;
}

export default async function Page({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();
  return <PageShell locale={locale}><main className="simplePage"><div className={`simpleInner ${styles.shell}`}>
    <nav className={styles.sidebar} aria-label="Browse by standard">
      <h2>Browse by standard</h2>
      <ul>{standards.map(({ id, name }) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
    </nav>
    <div className={styles.content}>
      <h1>Guidance, publications and tools</h1>
      {standards.map(standard => <section key={standard.id} className={styles.section} aria-labelledby={standard.id}>
        {standard.previousAnchor && <span id={standard.previousAnchor} className={styles.anchorAlias} aria-hidden="true" />}
        <h2 id={standard.id}>{standard.name} · Guidance, Publications and Tools</h2>
        <div className={styles.resourceLinks}>
          <ResourceLinks locale={locale} title="Guidance" links={standard.guidance} />
          <ResourceLinks locale={locale} title="Tools" links={[
            ...(standard.tools || []).map(([label, assessment]) =>
              [label, `/portal?standard=${encodeURIComponent(assessment)}#new-assessment`]),
            ...(standard.toolLinks || []),
          ]} />
        </div>
        {standard.books && <>
          <h3 className={styles.publicationsHeading}>Publications</h3>
          <div className={compactGrid}>
            {standard.books.map(slug => <BookCard key={slug} locale={locale} book={books.find(book => book.slug === slug)} />)}
          </div>
        </>}
        {standard.id === "iso-9001" && <>
          <h3 id="clause-guides" className={styles.publicationsHeading}>ISO 9001:2026 clause guides</h3>
          <p>Seven standalone guides at £4.99 each, with scenarios, worksheets and two poster annexes per guide.</p>
          <div className={compactGrid}>
            {CLAUSE_PUBLICATIONS.map(publication => <BookCard key={publication.code} locale={locale} book={{
              title: publication.topic, subtitle: "ISO 9001:2026 · Clause " + publication.clause, desc: publication.promise,
              pages: publication.pages, image: publication.image, slug: publication.slug,
              price: "£" + (publication.unitAmount / 100).toFixed(2), format: "PDF and printable posters",
            }} />)}
          </div>
          <h3 id="quality-improvement" className={styles.publicationsHeading}>Quality improvement</h3>
          <div className={compactGrid}>
            <BookCard locale={locale} book={books.find(book => book.slug === workbook.slug)} />
            <QualityPerformancePublicationCard locale={locale} />
          </div>
        </>}
      </section>)}
      <p className={styles.catalogueNote}>These guides provide independent commentary. Use an authorised copy of the applicable standard.</p>
    </div>
  </div></main></PageShell>;
}
