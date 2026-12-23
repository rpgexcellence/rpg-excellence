import { redirect } from "next/navigation";
import { requireRiskModuleAccess } from "../../../../lib/risk-assessment-workspace";
import { requireSelectedCompanyWorkspace } from "../../../../lib/company-workspace";
import { requirePlanAccess } from "../../../../lib/plan-access";
import { createClient } from "../../../../lib/supabase/server";

export default async function PermitsLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login?next=/portal/health-safety/permits");
  const destination = "/portal/health-safety/permits";
  if ((await requireSelectedCompanyWorkspace(destination))?.secondary) {
    await requireRiskModuleAccess("view", destination, "professional");
  } else {
    await requirePlanAccess(user, "professional", "Permit to Work");
  }
  return children;
}
