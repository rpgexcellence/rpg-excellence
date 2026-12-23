import { headers } from "next/headers";
import { UUID } from "../../../lib/zone-policy.mjs";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { requireSelectedCompanyWorkspace } from "../../../lib/company-workspace";
import { securityIncidentRoot, requireSecurityIncidentAccess } from "../../../lib/security-incident-workspace";
import { requirePlanAccess } from "../../../lib/plan-access";

export default async function InformationSecurityLayout({ children }) {
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  const requestHeaders = await headers();
  const path = requestHeaders.get("x-rpg-pathname") || "";
  const securityIncidentRoute = path === securityIncidentRoot || path.startsWith(securityIncidentRoot + "/");
  if (!user) {
    if (securityIncidentRoute) redirect("/portal/login?next=" + encodeURIComponent(path));
    const risk = requestHeaders.get("x-rpg-isms-risk");
    const next = risk && UUID.test(risk) ? "/portal/information-security/risk-management?risk=" + risk : "/portal/information-security";
    redirect("/portal/login?next=" + encodeURIComponent(next));
  }
  if (securityIncidentRoute && (await requireSelectedCompanyWorkspace(path))?.secondary) {
    await requireSecurityIncidentAccess("view", path);
    return children;
  }
  await requirePlanAccess(user, "professional", "Information Security");
  return children;
}
