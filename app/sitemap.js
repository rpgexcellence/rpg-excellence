import { publicationCatalogue } from "../lib/publication-catalogue.mjs";

export default function sitemap() {
  const base = "https://www.rpgexcellence.com";
  const locales = ["en"];
  const pages = [
    "",
    "/about",
    "/industries",
    "/how-it-works",
    "/how-it-works/risk-assessments",
    "/how-it-works/incidents-and-near-misses",
    "/how-it-works/workplace-inspections",
    "/how-it-works/powra",
    "/how-it-works/permit-to-work",
    "/how-it-works/management-of-change",
    "/how-it-works/document-control",
    "/how-it-works/people-roles-access",
    "/contact",
    "/partners",
    "/partners/apply",
    "/pricing",
    "/publications",
    ...publicationCatalogue.map(({ slug }) => `/publications/${slug}`),
    "/ai-tools",
    "/hs-hub",
    "/hs-hub/training",
    "/internal-audit",
    "/internal-audit-training",
    "/capa-8d",
    "/rca-8d-training",
    "/iso-9001",
    "/iso-14001",
    "/iso-45001",
    "/iso-22301",
    "/business-continuity",
    "/information-security",
    "/information-security/hub-at-a-glance",
    "/as9100-hub",
    "/iso-27001",
    "/iso-17025",
    "/iso-19011",
    "/iso-27001-readiness-software",
    "/security-and-trust",
    "/ai-assurance",
    "/terms",
    "/privacy",
    "/cookies",
    "/insights",
    "/insights/scenario-training-launch",
    "/insights/quality-powering-performance",
    "/insights/quality-culture-speaking-up",
    "/insights/iso-9001-2026-technical-insights-publication",
    "/insights/scan-check-report-workplace-safety",
    "/insights/offline-audit-fieldwork",
    "/insights/enterprise-integration-controlled-access",
    "/insights/beyond-the-asset-register",
    "/insights/iso-9001-2026-executive-release-analysis",
    "/insights/business-continuity-business-impact-analysis",
    "/insights/business-continuity-risk-assessment-hazard-scenarios",
    "/insights/business-continuity-roles-responsibilities",
    "/insights/the-extra-defender-rca-case-study",
    "/insights/a-word-from-rpg",
    "/insights/iso-9001-readiness",
    "/insights/iso-9001-2026-release",
    "/insights/quality-culture-iso-9001-2026",
    "/insights/iso-14001-readiness",
    "/insights/iso-45001-readiness",
    "/insights/iso-17024-readiness",
    "/insights/capa-8d-release",
    "/insights/structured-rca-profiling",
    "/insights/internal-audit-module",
    "/insights/health-safety-hub",
    "/insights/controlled-risk-assessment",
    "/insights/interactive-risk-heat-map",
    "/insights/risk-assessment-training",
    "/insights/iso-27001-gap-analysis-soa",
    "/insights/management-of-change-assurance",
    "/insights/permit-to-work-control",
    "/insights/powra-point-of-work",
    "/insights/iso-22301-business-continuity-readiness",
    "/insights/business-continuity-implementation-module-1",
  ];
  const now = new Date();
  return locales.flatMap((locale) =>
    pages.map((page) => ({
      url: "" + base + "/" + locale + page,
      lastModified: now,
      changeFrequency: page === "" ? "weekly" : "monthly",
      priority:
        page === ""
          ? 1
          : ["/hs-hub", "/internal-audit", "/capa-8d"].includes(page) ||
              page.startsWith("/iso-")
            ? 0.9
            : page.includes("training")
              ? 0.85
              : 0.7,
    })),
  );
}
