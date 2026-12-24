import { allowsGapAssessment, gapAssessmentLevel } from "./gap-assessment-permissions.mjs";
import { reportWorkspaceSubscription } from "./report-workspace";
import { securityIncidentSubscription } from "./security-incident-workspace";
import { supplierPortfolioSubscription } from "./supplier-portfolio-access";
import { canUseSwitchedRiskAssessments, canUseSwitchedRiskModule } from "./risk-assessment-workspace";
import { switchedPowraSite } from "./powra-workspace";
import { switchedCapaSubscription } from "./capa-workspace";
import { nonconformityWorkspaceSubscription } from "./company-nonconformity-access";
import { canAdministerCompanyPeople } from "./people-workspace-access.mjs";
import {ims} from "./communication-server";
import { canAccessExecutiveWorkspace } from "./executive-workspace";
import { switchedAssetPermission, switchedAssetSubscription } from "./asset-management";
import { assetPermission } from "./asset-permissions";
import { canUseSwitchedInspections } from "./inspection-workspace";
import { isIncidentAdministrator } from "./incident-policy.mjs";
import { getIncidentEntitlement } from "./incidents";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { getOrganizationAccess } from "./organization-access";
import { getUserSubscription, hasPlanAccess } from "./subscription";
import { commercialAccess } from "./commercial-access.mjs";
import { aviationProfile } from "./aviation-commercial-access.mjs";

const MODULE_GROUPS = {
  internal_audit: ["audits"],
  capa_8d: ["capa"],
  risk_management: ["health"],
  incidents: ["incidents"],
  business_continuity: ["bcp"],
  information_security: ["isms"],
  reports: ["reports"],
  supplier_assurance: ["suppliers"],
  people_access: ["people"],
};

const STARTER_GROUPS = ["assessments", "health", "bcp", "reports"];
const PROFESSIONAL_GROUPS = ["audits", "capa", "isms", "suppliers"];

export async function getPortalAccess(user) {
  const base = {
    groups: ["dashboard", "assessments"],
    professionalHealth: false,
    training: { health: false, audit: false, rca: false },
    organization: false,
    documentAccessLevel: "none",
    companyAdministrator: false,
    enterpriseIntegration: false,
    crossStandardMatrix: false,
    platformAdministrator: false,
    aerospaceHub: false,
  };

  if (!user?.id) return base;

  const [subscription, organizationAccess] = await Promise.all([
    getUserSubscription(user.id),
    getOrganizationAccess(),
  ]);

  const platformAdministrator =
    subscription?.access_source === "rpg_platform_administrator";
  const starter = hasPlanAccess(subscription, "starter");
  const professional = hasPlanAccess(subscription, "professional");
  const consultant = hasPlanAccess(subscription, "consultant");
  const allowedModules = new Set(
    (organizationAccess.permissions || [])
      .filter((permission) => permission.access_level !== "none")
      .map((permission) => permission.module_key),
  );
  const companyAdministrator = Boolean(
    organizationAccess.isOwner || organizationAccess.isCompanyAdministrator,
  );

  const incidentEntitlement = await getIncidentEntitlement(organizationAccess, { subscription });
  const groups = new Set(base.groups);
  if (canAccessExecutiveWorkspace(organizationAccess)) groups.add("executiveWorkspace");
  if (commercialAccess(user)) groups.add("commercial");
  if (
    incidentEntitlement.core && organizationAccess.organization &&
    (companyAdministrator || allowedModules.has("incidents"))
  )
    groups.add("incidents");
  let documentAccessLevel = "none";
  if (organizationAccess.organization) {
    groups.add("administration");
    const client = await createClient();
    const { data, error } = await client.rpc("company_document_access_level", { p_org: organizationAccess.organization.id });
    if (error) console.error("Unable to load Document Control access:", error);
    if (data && data !== "none") {
      documentAccessLevel = data;
      groups.add("evidence");
    }
  }
  if (canAdministerCompanyPeople(organizationAccess)) groups.add("people");

  const commerciallyAllowed = new Set([
    ...(starter ? STARTER_GROUPS : []),
    ...(professional ? PROFESSIONAL_GROUPS : []),
  ]);

  if (platformAdministrator || !organizationAccess.organization || companyAdministrator) {
    for (const group of commerciallyAllowed) groups.add(group);
  } else {
    for (const moduleKey of allowedModules) {
      for (const group of MODULE_GROUPS[moduleKey] || []) {
        if (commerciallyAllowed.has(group)) groups.add(group);
      }
    }
  }

  if (professional && organizationAccess.organization) {
    if (companyAdministrator || allowedModules.has("nonconformity")) groups.add("nonconformity");
    if (companyAdministrator || allowedModules.has("workplace_inspections")) groups.add("inspection");
    if (groups.has("nonconformity") || groups.has("inspection")) groups.add("findings");
  }
  const powraSupervision = professional && Boolean(
    organizationAccess.person?.account_type === "system" && organizationAccess.person.site_id &&
    organizationAccess.permissions?.some(permission =>
      permission.organization_id === organizationAccess.organization?.id &&
      permission.module_key === "powra_supervision" &&
      permission.access_level === "view" && permission.scope_type === "site"
    )
  );
  const assetAccess = assetPermission(organizationAccess);
  if (professional && assetAccess.allowed) groups.add("assets");

  const admin = createAdminClient();
  const { data: enrolments = [], error } = await admin
    .from("hs_training_enrolments")
    .select("expires_at,hs_training_courses!inner(academy_code)")
    .eq("learner_id", user.id)
    .in("status", [
      "not_started",
      "in_progress",
      "assessment_due",
      "failed",
      "passed",
    ]);

  if (error) console.error("Unable to load portal training access:", error);

  const now = Date.now();
  const academies = new Set(
    enrolments
      .filter(
        (row) => !row.expires_at || new Date(row.expires_at).getTime() > now,
      )
      .map((row) => row.hs_training_courses?.academy_code)
      .filter(Boolean),
  );
  const training = {
    health: academies.has("health_safety"),
    audit: academies.has("internal_audit"),
    rca: academies.has("rca_8d"),
  };

  if (organizationAccess.organization && !organizationAccess.isOwner) {
    if (allowsGapAssessment(gapAssessmentLevel(organizationAccess))) groups.add("assessments");
    else groups.delete("assessments");
  }
  const communicationSetup=await ims(organizationAccess);
  if(communicationSetup)groups.add("administration");
  if (organizationAccess.organization && !organizationAccess.isOwner) {
    if (hasPlanAccess(await switchedCapaSubscription(organizationAccess), "professional")) groups.add("capa");
    else groups.delete("capa");
  }
  if (!groups.has("isms") && await securityIncidentSubscription(organizationAccess)) groups.add("securityIncidents");
  if (!groups.has("reports") && await reportWorkspaceSubscription(organizationAccess)) groups.add("reports");
  const workspaceGroups = [...groups];
  const ownerSubscription=organizationAccess.organization&&!organizationAccess.isOwner?await getUserSubscription(organizationAccess.organization.owner_id):subscription;
  const aviation=aviationProfile({user,subscription,organizationAccess,ownerSubscription,workspaceGroups});

  if (training.health) groups.add("health");
  if (training.audit) groups.add("audits");
  if (training.rca) groups.add("capa");

  return {
    groups: [...groups],
    communicationSetup,workspaceGroups,
    powraSupervision,
    professionalHealth: platformAdministrator || professional,
    training,
    organization: Boolean(organizationAccess.organization),
    documentAccessLevel,
    companyAdministrator,
    enterpriseIntegration: platformAdministrator || consultant,
    crossStandardMatrix: platformAdministrator || professional,
    platformAdministrator,
    aerospaceHub: Boolean(aviation), aviationProfile: aviation,
    assetManagement: professional && assetAccess.allowed,
    assetManagementWrite: professional && assetAccess.canWrite,
  };
}

// Alternate-company modules use the same configured grants, after their company scope has been verified.
export async function getSwitchedPortalAccess(context) {
  const client = await createClient();
  const { data: documentAccessLevel, error } = await client.rpc("company_document_access_level", { p_org: context.organization.id });
  if (error) throw new Error("Document Control access could not be checked.");
  const groups = ["dashboard"];
  if (allowsGapAssessment(gapAssessmentLevel(context))) groups.push("assessments");
  if (canAdministerCompanyPeople(context)) groups.push("people");
  if (documentAccessLevel && documentAccessLevel !== "none") groups.push("evidence");
  const incidentGrant = context.permissions.some(permission =>
    permission.module_key === "incidents" && permission.access_level !== "none",
  ) || isIncidentAdministrator(context);
  if (incidentGrant && (await getIncidentEntitlement(context)).core) groups.push("incidents");
  const assets = switchedAssetPermission(context);
  const assetManagement = assets.allowed && hasPlanAccess(await switchedAssetSubscription(context), "professional");
  if (assetManagement) groups.push("assets");
  if (await canUseSwitchedInspections(context)) groups.push("inspection");
  if (hasPlanAccess(await nonconformityWorkspaceSubscription({ ...context, switchedCompany: true }), "professional")) groups.push("nonconformity");
  if (groups.includes("inspection") || groups.includes("nonconformity")) groups.push("findings");
  if (hasPlanAccess(await switchedCapaSubscription(context), "professional")) groups.push("capa");
  const powraSupervision = Boolean(await switchedPowraSite(context));
  if (powraSupervision) groups.push("powraSupervision");
  if (await canUseSwitchedRiskAssessments(context)) groups.push("riskAssessment");
  if (await supplierPortfolioSubscription(context)) groups.push("supplierPortfolio");
  if (await securityIncidentSubscription(context)) groups.push("securityIncidents");
  if (await reportWorkspaceSubscription(context)) groups.push("reports");
  if (await canUseSwitchedRiskModule(context, "professional")) groups.push("permit", "moc");
  return {
    powraSupervision, groups, workspaceGroups: groups, documentAccessLevel: documentAccessLevel || "none",
    assetManagement, assetManagementWrite: assetManagement && assets.canWrite, organization: true,
  };
}
