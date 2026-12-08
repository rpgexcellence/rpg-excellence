import { CONVERSATIONS_EDITIONS, conversationsBook, LEADERSHIP_SLUG, LEADERSHIP_EDITIONS, LEADERSHIP_COURSE_LISTING } from "../../../lib/leadership-publication.mjs";
import { publicationCatalogue } from "../../../lib/publication-catalogue.mjs";
import { ISO19011_PUBLICATION as auditGuide } from "../../../lib/iso19011-publication.mjs";
import { ISO45001_PUBLICATION as healthSafetyGuide } from "../../../lib/iso45001-publication.mjs";
import { ISO14001_PUBLICATION as environmentalGuide } from "../../../lib/iso14001-publication.mjs";
import { GLOBAL_ISO9001_PUBLICATION as globalGuide } from "../../../lib/global-iso9001-publication.mjs";
import { publication as qualityPerformance } from "../../../lib/quality-performance-publication";
import { PUBLICATIONS } from "../../../lib/publications.mjs";
import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import { locales } from "../../../lib/i18n";
import Storefront from "./Storefront";

export const metadata = {
  alternates: { canonical: "/en/publications" },
  title: "Publications, Leadership and ISO Guidance | RPG Excellence",
  description: "Browse RPG Excellence guidance, publications and tools by standard, including ISO 9001, ISO 14001, ISO 45001, ISO 19011, ISO/IEC 17025, ISO/IEC 27001 and ISO/IEC 17024.",
};

const standards = [
  { id: "leadership", name: "Leadership", guidance: [["Elevate Leadership training", LEADERSHIP_COURSE_LISTING]], books: [conversationsBook.slug, LEADERSHIP_SLUG] },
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

const featured = [conversationsBook.slug, LEADERSHIP_SLUG, globalGuide.slug, environmentalGuide.slug, "decoding-iso-17025-2017", healthSafetyGuide.slug];

const editionPrices = new Map([[LEADERSHIP_SLUG, LEADERSHIP_EDITIONS[0].unitAmount], [conversationsBook.slug, CONVERSATIONS_EDITIONS[0].unitAmount]]);

const storefrontBooks = publicationCatalogue.map(book => ({
  slug: book.slug,
  title: book.title,
  desc: book.desc,
  pages: book.pages,
  format: book.format ?? "PDF",
  amount: editionPrices.get(book.slug) ?? (book.slug === qualityPerformance.slug ? qualityPerformance.amount : prices.get(book.slug)),
  fromPrice: editionPrices.has(book.slug),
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
