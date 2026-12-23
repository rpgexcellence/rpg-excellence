import HealthSafetySectionShell from "../../../components/HealthSafetySectionShell";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { requirePlanAccess } from "../../../lib/plan-access";
import { headers } from "next/headers";
import { requireSelectedCompanyWorkspace } from "../../../lib/company-workspace";
import { POWRA_ROOT } from "../../../lib/powra-workflow.mjs";
import { requireRiskAssessmentAccess, riskAssessmentRoot } from "../../../lib/risk-assessment-workspace";
import { requireSwitchedPowraSite } from "../../../lib/powra-workspace";
import { requireWorkspaceInspectionAccess } from "../../../lib/inspection-workspace";

const inspectionRoot = "/portal/health-safety/workplace-inspections";

export default async function HealthSafetyLayout({ children }) {
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  const pathname = (await headers()).get("x-rpg-pathname") || "/portal/health-safety";
  if (!user) {
    const destination = /^\/portal\/health-safety(?:\/|$)/.test(pathname) ? pathname : "/portal/health-safety";
    redirect("/portal/login?next=" + encodeURIComponent(destination));
  }
  if (pathname === inspectionRoot || pathname.startsWith(inspectionRoot + "/")) {
    const selection = await requireSelectedCompanyWorkspace(pathname);
    if (selection?.secondary) {
      await requireWorkspaceInspectionAccess("workplace_inspections", "view", pathname);
      return children;
    }
  }

  if (pathname === POWRA_ROOT || pathname.startsWith(POWRA_ROOT + "/")) {
    if (await requireSwitchedPowraSite(pathname)) return children;
  }
  const riskActionsRoot = "/portal/health-safety/actions";
  if ([riskAssessmentRoot, riskActionsRoot].some(root => pathname === root || pathname.startsWith(root + "/"))) {
    const selection = await requireSelectedCompanyWorkspace(pathname);
    if (selection?.secondary) {
      await requireRiskAssessmentAccess("view", pathname);
      return children;
    }
  }
  const professionalRiskRoutes = ["/portal/health-safety/permits", "/portal/health-safety/moc"];
  if (professionalRiskRoutes.some(root => pathname === root || pathname.startsWith(root + "/"))) {
    if ((await requireSelectedCompanyWorkspace(pathname))?.secondary) return children;
  }
  const personalTrainingRoute = pathname.startsWith(
    "/portal/health-safety/training",
  );
  if (!personalTrainingRoute) {
    await requirePlanAccess(user, "starter", "Health and Safety");
  }
  return <HealthSafetySectionShell>{children}</HealthSafetySectionShell>;
}
