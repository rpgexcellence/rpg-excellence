import "server-only";
import { redirect } from "next/navigation";
import { requireSelectedCompanyWorkspace } from "./company-workspace";
import { getOrganizationAccess } from "./organization-access";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { getAssessmentAccessState } from "./assessment-access";
import { getUserSubscription, hasActiveSubscription } from "./subscription";
import { allowsGapAssessment, gapAssessmentLevel } from "./gap-assessment-permissions.mjs";

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function getGapAssessmentWorkspace(destination = "/portal/history") {
  const selected = await requireSelectedCompanyWorkspace(destination);
  const context = selected?.access || await getOrganizationAccess();
  return { ...context, selected: Boolean(selected), level: gapAssessmentLevel(context) };
}

export async function getAssessmentOrganizationAccess(assessmentId, minimumLevel = "view") {
  const workspace = await getGapAssessmentWorkspace(`/portal/assessments/${assessmentId}`);
  const { user, organization, selected, level } = workspace;
  if (!user || !UUID.test(assessmentId)) return { ...workspace, allowed: false };
  const companyScope = selected || (organization && organization.owner_id !== user.id);
  if (companyScope && (!organization || !allowsGapAssessment(level, minimumLevel))) {
    return { ...workspace, allowed: false };
  }

  // The question and scoring catalog remains protected by authenticated-user policies.
  const referenceClient = await createClient();
  const client = companyScope ? createAdminClient() : referenceClient;
  const record = client.from("assessments").select("*").eq("id", assessmentId);
  if (companyScope) record.eq("organization_id", organization.id);
  else record.eq("owner_id", user.id);
  const { data: assessment, error } = await record.maybeSingle();
  if (error) throw new Error("Assessment access could not be verified.");
  if (!assessment || (companyScope && assessment.workspace_type === "soa_only" && assessment.owner_id !== user.id)) {
    return { ...workspace, allowed: false };
  }

  return {
    ...workspace,
    allowed: true,
    assessment,
    client,
    referenceClient,
    level: companyScope ? level : "owner",
    isOwner: assessment.owner_id === user.id && (!companyScope || organization.owner_id === user.id),
    recordOwnerId: assessment.owner_id,
  };
}

export async function requireAssessmentOrganizationAccess(assessmentId, minimumLevel = "view") {
  const context = await getAssessmentOrganizationAccess(assessmentId, minimumLevel);
  if (!context.user) redirect(`/portal/login?next=${encodeURIComponent("/portal/assessments/" + assessmentId)}`);
  if (!context.allowed) redirect("/portal/my-access?error=assessment_access");
  return context;
}

export async function getWorkspaceAssessmentAccessState(context) {
  if (context.isOwner) return getAssessmentAccessState(context.user.id, context.assessment.id);
  const subscription = await getUserSubscription(context.organization.owner_id);
  const active = subscription?.access_source !== "organization_subscription" && hasActiveSubscription(subscription);
  const canContribute = active && allowsGapAssessment(context.level, "contribute");
  return {
    source: active ? "subscription" : "none",
    assessmentPassId: null,
    canEditAssessment: canContribute,
    canManageRemediation: canContribute,
  };
}

export async function requireWorkspaceAssessmentWrite(assessmentId, minimumLevel = "contribute", remediation = false) {
  const context = await requireAssessmentOrganizationAccess(assessmentId, minimumLevel);
  const state = await getWorkspaceAssessmentAccessState(context);
  if (!(remediation ? state.canManageRemediation : state.canEditAssessment)) {
    throw new Error("This assessment is read-only because its completion or corrective-action access has ended.");
  }
  return { ...context, state };
}
