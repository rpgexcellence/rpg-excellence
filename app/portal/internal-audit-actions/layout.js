import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { requireSelectedCompanyWorkspace } from "../../../lib/company-workspace";
import { requireNonconformityWorkspace } from "../../../lib/company-nonconformity-access";
import { requirePlanAccess } from "../../../lib/plan-access";

export default async function InternalAuditActionsLayout({ children }) {
  const s = await createClient(); const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/portal/login?next=/portal/internal-audit-actions");
  const selection = await requireSelectedCompanyWorkspace("/portal/internal-audit-actions");
  if (selection?.secondary) await requireNonconformityWorkspace();
  else await requirePlanAccess(user, "professional", "Internal Audit Findings and Actions");
  return children;
}
