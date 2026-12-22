import { redirect } from "next/navigation";
import { requireMocWorkspaceAccess } from "../../../../lib/risk-assessment-workspace";
import { requireSelectedCompanyWorkspace } from "../../../../lib/company-workspace";
import { requirePlanAccess } from "../../../../lib/plan-access";
import { createClient } from "../../../../lib/supabase/server";

export default async function MocLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login?next=/portal/health-safety/moc");
  if ((await requireSelectedCompanyWorkspace("/portal/health-safety/moc"))?.secondary) {
    await requireMocWorkspaceAccess("view");
  } else {
    await requirePlanAccess(user, "professional", "Management of Change");
  }
  return children;
}
