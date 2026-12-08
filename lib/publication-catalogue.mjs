import { conversationsBook, leadershipBook } from "./leadership-publication.mjs";
import { CLAUSE_PUBLICATIONS } from "./iso9001-clause-publications.mjs";
import { publication as qualityPerformance } from "./quality-performance-publication.js";
import { EIGHT_D_PUBLICATION as workbook } from "./eight-d-publication.mjs";
import { ISO19011_PUBLICATION as auditGuide } from "./iso19011-publication.mjs";
import { ISO45001_PUBLICATION as healthSafetyGuide } from "./iso45001-publication.mjs";
import { ISO14001_PUBLICATION as environmentalGuide } from "./iso14001-publication.mjs";
import { GLOBAL_ISO9001_PUBLICATION as globalGuide } from "./global-iso9001-publication.mjs";

const books = [
  conversationsBook,
  leadershipBook,
  { ...healthSafetyGuide, title: healthSafetyGuide.name, desc: healthSafetyGuide.description, format: "PDF, Excel and workshop posters" },
  { ...globalGuide, title: globalGuide.name, desc: globalGuide.description, format: "PDF, Excel and workshop posters" },
  { ...workbook, title: workbook.name, desc: workbook.description, pages: 32, format: "PDF workbook and colour posters" },
  { ...auditGuide, title: auditGuide.name, desc: auditGuide.description, format: "PDF and forms" },
  { title: "Decoding Environmental Aspects", subtitle: "Climate, biodiversity and life cycle decisions", desc: "A practical environmental workbook with five reusable worksheets, a worked water-and-waste case and four guidance posters. Includes a separate printable poster PDF.", pages: 30, format: "PDF bundle", image: "/images/publications/environmental-aspects.png", slug: "decoding-environmental-aspects" },
  { title: "ISO 9001:2026 Technical Insights & Poster Collection", subtitle: "Collected published series · Clauses 4–10", desc: "Seven complete technical articles, seven chapter covers and 21 supporting posters. Reviewed collected edition with all articles and posters inside one PDF.", pages: 53, format: "PDF", image: "/publications/iso-9001-2026-technical-insights-cover.png", slug: "iso-9001-2026-technical-insights" },
  { title: "Decoding ISO/IEC 17025:2017", subtitle: "Testing & Calibration Laboratories", desc: "Translate technical laboratory requirements into practical implementation: impartiality, competence, traceability, uncertainty, decision rules, result validity and audit evidence. Includes technical examples, templates and posters.", pages: 52, image: "/images/publications/iso17025-revision-2-1.webp", slug: "decoding-iso-17025-2017" },
  { title: "Decoding ISO 9001:2026", subtitle: "Quality Management", desc: "Understand requirements, test evidence and make stronger quality decisions. Clause-by-clause guidance, practical examples and Annex A interpretation.", pages: 33, slug: "decoding-iso-9001-2026" },
  { ...environmentalGuide, title: environmentalGuide.name, desc: environmentalGuide.description, format: "PDF, Excel and workshop posters" },
];

export const publicationCatalogue = [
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
