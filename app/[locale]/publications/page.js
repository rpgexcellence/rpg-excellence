import { ISO19011_PUBLICATION as auditGuide } from "../../../lib/iso19011-publication.mjs";
import { ISO45001_PUBLICATION as healthSafetyGuide } from "../../../lib/iso45001-publication.mjs";
import { ISO14001_PUBLICATION as environmentalGuide } from "../../../lib/iso14001-publication.mjs";
import { GLOBAL_ISO9001_PUBLICATION as globalGuide } from "../../../lib/global-iso9001-publication.mjs";
import { CLAUSE_PUBLICATIONS } from "../../../lib/iso9001-clause-publications.mjs";
import { publication as qualityPerformance } from "../../../lib/quality-performance-publication";
import { PUBLICATIONS } from "../../../lib/publications.mjs";
import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import { EIGHT_D_PUBLICATION as workbook } from "../../../lib/eight-d-publication.mjs";
import Storefront from "./Storefront";

export const metadata = {
  title: "ISO Guidance, Publications and Tools | RPG Excellence",
  description: "Browse RPG Excellence guidance, publications and tools by standard, including ISO 9001, ISO 14001, ISO 45001, ISO 19011, ISO/IEC 17025, ISO/IEC 27001 and ISO/IEC 17024.",
};

const books = [
  { ...healthSafetyGuide, title: healthSafetyGuide.name, desc: healthSafetyGuide.description, format: "PDF" },
  { ...globalGuide, title: globalGuide.name, desc: globalGuide.description, format: "PDF, Excel and workshop posters" },
  { ...workbook, title: workbook.name, desc: workbook.description, pages: 32, format: "PDF workbook and colour posters" },
  { ...auditGuide, title: auditGuide.name, desc: auditGuide.description, format: "PDF and forms" },
  { title: "Decoding Environmental Aspects", subtitle: "Climate, biodiversity and life cycle decisions", desc: "A practical environmental workbook with five reusable worksheets, a worked water-and-waste case and four guidance posters. Includes a separate printable poster PDF.", pages: 30, format: "PDF bundle", image: "/images/publications/environmental-aspects.png", slug: "decoding-environmental-aspects" },
  { title: "ISO 9001:2026 Technical Insights & Poster Collection", subtitle: "Collected published series · Clauses 4–10", desc: "Seven complete technical articles, seven chapter covers and 21 supporting posters. Reviewed collected edition with all articles and posters inside one PDF.", pages: 53, format: "PDF", image: "/publications/iso-9001-2026-technical-insights-cover.png", slug: "iso-9001-2026-technical-insights" },
  { title: "Decoding ISO/IEC 17025:2017", subtitle: "Testing & Calibration Laboratories", desc: "Translate technical laboratory requirements into practical implementation: impartiality, competence, traceability, uncertainty, decision rules, result validity and audit evidence. Includes technical examples, templates and posters.", pages: 52, image: "/images/publications/iso17025-revision-2-1.webp", slug: "decoding-iso-17025-2017" },
  { title: "Decoding ISO 9001:2026", subtitle: "Quality Management", desc: "Understand requirements, test evidence and make stronger quality decisions. Clause-by-clause guidance, practical examples and Annex A interpretation.", pages: 33, slug: "decoding-iso-9001-2026" },
  { ...environmentalGuide, title: environmentalGuide.name, desc: environmentalGuide.description, format: "PDF, Excel and workshop posters" },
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
    id: "iso-45001",
    name: "ISO 45001",
    guidance: [["ISO 45001 at a glance", "/iso-45001"]],
    tools: [["Occupational health and safety gap assessment", "ISO 45001:2018"]],
    books: [healthSafetyGuide.slug],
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

const prices = new Map(Object.values(PUBLICATIONS).map(({ slug, unitAmount }) => [slug, unitAmount]));

const catalogue = [
  ...books,
  ...CLAUSE_PUBLICATIONS.map(publication => ({
    ...publication,
    title: `Clause ${publication.clause} · ${publication.topic}`,
    desc: publication.promise,
    format: "PDF and printable posters",
    landscape: true,
  })),
  {
    ...qualityPerformance,
    desc: "Connect quality measures to decisions and verified results. Includes worked examples, worksheets and review tools.",
    image: "/images/publications/quality-performance.png",
    landscape: true,
  },
];

const featured = [globalGuide.slug, environmentalGuide.slug, "decoding-iso-17025-2017", healthSafetyGuide.slug];

const storefrontBooks = catalogue.map(book => ({
  slug: book.slug,
  title: book.title,
  desc: book.desc,
  pages: book.pages,
  format: book.format ?? "PDF",
  amount: book.slug === qualityPerformance.slug ? qualityPerformance.amount : prices.get(book.slug),
  image: book.image ?? null,
  landscape: Boolean(book.landscape) || book.slug === "decoding-environmental-aspects",
  standard: standards.find(standard => standard.books?.includes(book.slug))?.id ?? "iso-9001",
}));

export default async function Page({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return <PageShell locale={locale}>
    <Storefront locale={locale} products={storefrontBooks} standards={standards} featured={featured} />
  </PageShell>;
}
