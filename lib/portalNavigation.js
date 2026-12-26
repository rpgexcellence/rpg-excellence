import {COMMERCIAL_INTEGRATIONS_PATH,showCommercialIntegrationNavigation} from './commercial-integration-access.mjs';
import { EXECUTIVE_WORKSPACE_PATH, EXECUTIVE_WORKSPACE_VIEWS, executiveWorkspaceHref } from "./executive-workspace.js";

const item = (label, href) => ({
  label,
  href,
});
export const PORTAL_NAVIGATION = [
  {
    id: "commercial",
    label: "Commercial Hub",
    href: "/portal/marketing",
    children: [item("Publication Discovery", "/portal/marketing?view=publication-discovery"), item("Intelligence Studio", "/portal/marketing/intelligence")],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/portal",
    exact: true,
  },
  {
    id: "executiveWorkspace",
    label: "Executive Workspace",
    href: EXECUTIVE_WORKSPACE_PATH,
    children: EXECUTIVE_WORKSPACE_VIEWS.map(([view, label]) => item(label, executiveWorkspaceHref(view))),
  },
  {
    id: "tasks",
    label: "My Tasks & Approvals",
    href: "/portal/tasks",
    matches: ["/portal/management-oversight"],
  },
  {
    id: "riskAssessment",
    label: "Risk Assessments",
    href: "/portal/health-safety/risk-assessment",
    children: [
      item("Risk Assessment Register", "/portal/health-safety/risk-assessment"),
      item("Actions & Verification", "/portal/health-safety/actions"),
    ],
  },
  {
    id: "permit",
    label: "Permit to Work",
    href: "/portal/health-safety/permits",
  },
  {
    id: "moc",
    label: "Management of Change",
    href: "/portal/health-safety/moc",
  },
  {
    id: "powraSupervision",
    label: "POWRA site supervision",
    href: "/portal/health-safety/powra?scope=site",
  },
  {
    id: "incidents",
    label: "Accident, Incident & Near Misses",
    href: "/portal/incidents",
    children: [
      item("Incident Dashboard", "/portal/incidents"),
      item("Report Register", "/portal/incidents?view=register"),
      item("New Report", "/portal/incidents/new"),
      item("Incident Administration", "/portal/incidents/admin"),
    ],
  },
  {
    id: "assessments",
    label: "Assessments",
    href: "/portal/history",
    matches: ["/portal/assessments", "/portal/cross-standard-matrix"],
    children: [
      item("Gap Analysis Register", "/portal/history"),
      item(
        "New ISO/IEC 17025 Assessment",
        "/portal?standard=ISO%2FIEC%2017025%3A2017#new-assessment",
      ),
      item("Gap Analysis Board", "/portal/history?view=management-board"),
      item("Cross-Standard Matrix", "/portal/cross-standard-matrix"),
      item(
        "New ISO 9001:2026 Assessment",
        "/portal?standard=ISO%209001%3A2026#new-assessment",
      ),
      item("In Progress", "/portal/history?view=in-progress"),
      item("Completed", "/portal/history?view=completed"),
      item("Archived", "/portal/history?view=archived"),
    ],
  },
  {
    id: "audits",
    label: "Internal Audits",
    href: "/portal/internal-audits",
    matches: [
      "/portal/internal-audit",
      "/portal/internal-audit-programme",
      "/portal/internal-audit-fmea-planning",
      "/portal/internal-auditor-verification",
    ],
    children: [
      item("Audit Command Centre", "/portal/internal-audits"),
      item("Internal Audit Hub", "/portal/internal-audit"),
      item("3-Year Audit Programme", "/portal/internal-audit-programme"),
      item("FMEA Risk Planning", "/portal/internal-audit-fmea-planning"),
      item("Auditor Verification", "/portal/internal-auditor-verification"),
      item("Audit Training", "/portal/internal-audit/training"),
    ],
  },
  {
    id: "findings",
    label: "Findings & Actions",
    href: "/portal/internal-audit-actions",
    children: [
      item("NC Register", "/portal/internal-audit-actions"),
      item(
        "NC Management Board",
        "/portal/internal-audit-actions?view=management",
      ),
      item("Workplace Inspection findings", "/portal/internal-audit-actions?source=workplace_inspection"),
      item("Workplace Inspections", "/portal/health-safety/workplace-inspections"),
    ],
  },
  {
    id: "capa",
    label: "CAPA-8D",
    href: "/portal/rca",
    expanded: true,
    children: [
      item("CAPA-8D Register", "/portal/rca"),
      item("Management Board", "/portal/rca?view=management-board"),
      item("Open Cases", "/portal/rca?view=open"),
      item("Awaiting Verification", "/portal/rca?view=verification"),
      item("Closed Cases", "/portal/rca?view=closed"),
      item("RCA–8D Training", "/portal/rca/training"),
    ],
  },
  {
    id: "health",
    label: "Health & Safety Hub",
    href: "/portal/health-safety",
    expanded: true,
    children: [
      item("H&S Dashboard", "/portal/health-safety"),
      item("Risk Assessments", "/portal/health-safety/risk-assessment"),
      item(
        "Create Risk Assessment",
        "/portal/health-safety/risk-assessment/new",
      ),
      item("POWRA", "/portal/health-safety/powra"),
      item("Permit to Work", "/portal/health-safety/permits"),
      item("Management of Change", "/portal/health-safety/moc"),
      item(
        "Workplace Inspections",
        "/portal/health-safety/workplace-inspections",
      ),
      item("Actions & Verification", "/portal/health-safety/actions"),
      item("Training Academy", "/portal/health-safety/training"),
      item("My Certificates", "/portal/health-safety/training/certificates"),
    ],
  },
  {
    id: "bcp",
    label: "Business Continuity",
    href: "/portal/business-continuity",
    expanded: true,
    children: [
      item("BCP Dashboard", "/portal/business-continuity"),
      item("Site Profile", "/portal/business-continuity/site-profile"),
      item("Learning Path", "/portal/business-continuity/training"),
      item(
        "Context & Interested Parties",
        "/portal/business-continuity/context",
      ),
      item("Roles & Responsibilities", "/portal/business-continuity/roles"),
      item("Hazard Scenarios", "/portal/business-continuity/hazard-scenarios"),
      item("Business Impact Analysis", "/portal/business-continuity/bia"),
      item(
        "Outsourced Processes",
        "/portal/business-continuity/outsourced-processes",
      ),
      item(
        "Strategies & Solutions",
        "/portal/business-continuity/strategies-solutions",
      ),
      item(
        "Incident Management",
        "/portal/business-continuity/incident-management",
      ),
      item("BCP Plan", "/portal/business-continuity/plans"),
      item(
        "ISO 22301 Assessment",
        "/portal?standard=ISO%2022301%3A2019#new-assessment",
      ),
    ],
  },
  {
    id: "evidence",
    label: "Document Management",
    href: "/portal/documents",
    children: [
      item("Overview", "/portal/documents"),
      item("Document Register", "/portal/documents?section=register"),
      item("Create Document", "/portal/documents?section=create"),
      item("My Tasks", "/portal/tasks?module=documents"),
      item("Approvals", "/portal/documents?section=approvals"),
      item("Review Schedule", "/portal/documents?section=reviews"),
      item("Document Links", "/portal/documents?section=links"),
      item("Obsolete Documents", "/portal/documents?section=obsolete"),
      item("Reports & KPIs", "/portal/documents?section=reports"),
      item("Configuration", "/portal/documents/settings"),
    ],
  },
  {
    id: "reports",
    label: "Reports",
    href: "/portal/reports",
  },
  {
    id: "securityIncidents",
    label: "Security Incidents",
    href: "/portal/information-security/incidents",
  },
  {
    id: "isms",
    label: "Information Security",
    href: "/portal/information-security",
    matches: ["/portal/soa"],
    children: [
      item("ISMS Hub", "/portal/information-security"),
      item("Risk Management", "/portal/information-security/risk-management"),
      item("Security Incidents", "/portal/information-security/incidents"),
      item("Statement of Applicability", "/portal/soa"),
      item("Management Board", "/portal/soa/management-board"),
      item("Executive Report", "/portal/soa/management-board/executive-report"),
    ],
  },
  {
    id: "supplierPortfolio",
    label: "Supplier Assurance Portfolio",
    href: "/portal/suppliers/portfolio",
  },
  {
    id: "suppliers",
    label: "Supplier Assurance",
    href: "/portal/suppliers",
    children: [
      item("Supplier Register", "/portal/suppliers"),
      item("Management Board", "/portal/suppliers?view=board"),
      item("New Supplier", "/portal/suppliers?new=1"),
    ],
  },
  {
    id: "assets",
    label: "Asset Management",
    href: "/portal/asset-management",
    matches: ["/portal/company/assets"],
    children: [
      item("Asset Management Dashboard", "/portal/asset-management"),
      item("Create New Asset", "/portal/asset-management/new"),
      item("Asset Register", "/portal/asset-management/register"),
      item("Maintenance & PPM", "/portal/asset-management/maintenance"),
    ],
  },
  {
    id: "administration",
    label: "Administration",
    href: "/portal/company/setup",
    matches: [
      "/portal/admin",
      "/portal/company/communications",
      "/portal/company/business-profile",
      "/portal/company/sites",
      "/portal/company/integrations",
    ],
    children: [
      item("Company Setup", "/portal/company/setup"),
      item("Enterprise Integration", "/portal/company/integrations"),
      item("Commercial & AI Integrations", COMMERCIAL_INTEGRATIONS_PATH),
      item("Communication Setup", "/portal/company/communications"),
    ],
  },
  {
    id: "people",
    label: "People, Roles & Access",
    href: "/portal/company/people",
  },
];
const TRAINING_ONLY_CHILDREN = {
  health: [
    "/portal/health-safety/training",
    "/portal/health-safety/training/certificates",
  ],
  audits: ["/portal/internal-audit/training"],
  capa: ["/portal/rca/training"],
};
const PROFESSIONAL_HEALTH_CHILDREN = new Set([
  "/portal/health-safety/powra",
  "/portal/health-safety/permits",
  "/portal/health-safety/moc",
  "/portal/health-safety/workplace-inspections",
]);
export function navigationForAccess(access) {
  if (!access) return PORTAL_NAVIGATION.map(g=>g.id==="administration"?{...g,children:g.children.filter(x=>x.href!=="/portal/company/communications"&&x.href!==COMMERCIAL_INTEGRATIONS_PATH)}:g).filter(group => !["commercial", "executiveWorkspace"].includes(group.id));
  const allowedGroups = new Set(access.groups || []);
  return PORTAL_NAVIGATION.flatMap((group) => {
    // Every authenticated company user needs their controlled assignment view.
    if (group.id !== "tasks" && !allowedGroups.has(group.id)) {
      return [];
    }
    let children = group.children;
    const trainingOnly =
      (group.id === "health" &&
        access.training?.health &&
        !access.workspaceGroups?.includes("health")) ||
      (group.id === "audits" &&
        access.training?.audit &&
        !access.workspaceGroups?.includes("audits")) ||
      (group.id === "capa" &&
        access.training?.rca &&
        !access.workspaceGroups?.includes("capa"));
    if (trainingOnly) {
      const routes = new Set(TRAINING_ONLY_CHILDREN[group.id] || []);
      children = (children || []).filter((entry) => routes.has(entry.href));
    } else if (group.id === "assessments") {
      children = (children || []).filter(
        (entry) =>
          access.secondaryWorkspace ? entry.href.startsWith("/portal/history") :
            entry.href !== "/portal/cross-standard-matrix" || access.crossStandardMatrix,
      );
    } else if (group.id === "findings") {
      children = (children || []).filter((entry) =>
        entry.href.includes("workplace")
          ? allowedGroups.has("inspection")
          : allowedGroups.has("nonconformity"),
      );
      if (access.secondaryWorkspace) {
        children = children.map(entry => entry.href === "/portal/internal-audit-actions?source=workplace_inspection"
          ? { ...entry, href: "/portal/health-safety/workplace-inspections?view=findings" } : entry);
      }
    } else if (group.id === "health") {
      children = (children || []).filter((entry) =>
        (access.professionalHealth || !PROFESSIONAL_HEALTH_CHILDREN.has(entry.href)) &&
        (entry.href !== "/portal/health-safety/workplace-inspections" || allowedGroups.has("inspection")),
      );
    } else if (group.id === "capa" && access.secondaryWorkspace) {
      children = (children || []).filter(entry => !entry.href.startsWith("/portal/rca/training"));
    } else if (group.id === "assets" && !access.assetManagementWrite) {
      children = (children || []).filter(entry => entry.href !== "/portal/asset-management/new");
    } else if (group.id === "evidence") {
      children = (children || []).filter(entry => {
        if (entry.href === "/portal/documents/settings") return access.companyAdministrator;
        if (entry.href === "/portal/documents?section=create") return access.documentAccessLevel !== "view";
        return true;
      });
    } else if (group.id === "administration") {
      children = (children || []).filter((entry) => {
        if(entry.href===COMMERCIAL_INTEGRATIONS_PATH)return showCommercialIntegrationNavigation(access);
        if(entry.href==="/portal/company/communications")return !!access.communicationSetup;
        if (
          entry.href === "/portal/company/setup" &&
          !access.companyAdministrator
        )
          return false;

        if (
          entry.href === "/portal/company/integrations" &&
          (!access.companyAdministrator || !access.enterpriseIntegration)
        ) {
          return false;
        }
        return true;
      });
    }
    return [
      {
        ...group,
        href: group.id==="administration"&&access.communicationSetup&&!access.companyAdministrator?"/portal/company/communications":group.id === "findings" && !allowedGroups.has("nonconformity")
          ? (access.secondaryWorkspace ? "/portal/health-safety/workplace-inspections" : "/portal/internal-audit-actions?source=workplace_inspection") : group.href,
        children,
      },
    ];
  });
}
const under = (path, base) => path === base || path.startsWith("" + base + "/");
export function portalGroupActive(group, path, search = "") {
  if (group.id === "findings") return under(path, "/portal/internal-audit-actions");
  if (group.id === "evidence" && path === "/portal/tasks" && new URLSearchParams(search).get("module") === "documents") {
    return true;
  }
  if (/^\/portal\/assessments\/[^/]+\/soa(?:\/|$)/.test(path)) {
    return group.id === "isms";
  }
  return group.exact
    ? path === group.href
    : [group.href, ...(group.matches || [])].some((base) => under(path, base));
}
export function portalActiveChild(group, path, search = "") {
  if (
    group.id === "isms" &&
    /^\/portal\/assessments\/[^/]+\/soa(?:\/|$)/.test(path)
  ) {
    return "/portal/soa";
  }
  const current = new URLSearchParams(search);
  const matches = (group.children || []).filter((entry) => {
    const url = new URL(entry.href, "https://portal.invalid");
    if (!under(path, url.pathname)) {
      return false;
    }
    for (const [key, value] of url.searchParams) {
      if (current.get(key) !== value) {
        return false;
      }
    }

    // The register is the default view; query view/family links take precedence.
    if (
      !url.search &&
      (path === "/portal/history" ||
        path === "/portal/rca" ||
        path === "/portal/internal-audit-actions") &&
      current.has("view") &&
      !["register", "all"].includes(current.get("view"))
    ) {
      return false;
    }
    if (group.id === "evidence" && path === "/portal/documents") {
      if (current.has("section") && !url.searchParams.has("section")) return false;
      if (!url.search && (current.get("view") === "operational" || current.has("family"))) return false;
    }
    return true;
  });
  if (group.id === "evidence" && under(path, "/portal/documents") && (path !== "/portal/documents" || !matches.length) && !path.startsWith("/portal/documents/settings")) {
    return "/portal/documents?section=register";
  }
  return (
    matches.sort((a, b) => {
      const au = new URL(a.href, "https://portal.invalid");
      const bu = new URL(b.href, "https://portal.invalid");
      return (
        bu.pathname.length - au.pathname.length ||
        Number(Boolean(bu.search)) - Number(Boolean(au.search))
      );
    })[0]?.href || null
  );
}
export function portalStandalone(path) {
  return (
    [
      "/portal/login",
      "/portal/workspaces",
      "/portal/forgot-password",
      "/portal/reset-password",
      "/portal/update-password",
      "/portal/signup",
      "/portal/register",
    ].some((base) => under(path, base)) || /\/(print|pdf)(\/|$)/.test(path)
  );
}
