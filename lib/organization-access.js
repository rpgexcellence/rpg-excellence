import { redirect } from "next/navigation";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

const ranks = { none: 0, view: 1, contribute: 2, review: 3, approve: 4, admin: 5, owner: 6 };

export function isCurrentCompanyAdministrator(functions) {
  const today = new Date().toISOString().slice(0, 10);

  return functions.some(
    (item) =>
      item.function_key === "company_administrator" &&
      item.status === "authorised" &&
      (!item.expires_at || item.expires_at >= today),
  );
}

export async function getOrganizationAccess(moduleKey = null, minimumLevel = "view") {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, organization: null, person: null, level: "none", allowed: false, permissions: [], functions: [] };
  const admin = createAdminClient();
  const { data: owned } = await admin.from("organizations").select("*").eq("owner_id", user.id).order("created_at").limit(1).maybeSingle();
  if (owned) return { user, organization: owned, person: null, level: "owner", allowed: true, permissions: [], functions: [], isOwner: true };
  const { data: person } = await admin.from("organization_people").select("*").eq("user_id", user.id).eq("account_status", "active").order("created_at").limit(1).maybeSingle();
  if (!person) return { user, organization: null, person: null, level: "none", allowed: false, permissions: [], functions: [] };
  const { data: organization, error } = await admin.from("organizations").select("*").eq("id", person.organization_id).single();
  if (error || !organization) throw new Error("Company access could not be verified.");
  const context = await loadOrganizationAuthority(admin, user, organization, person);
  return organizationModuleAccess(context, moduleKey, minimumLevel);
}

export async function loadOrganizationAuthority(admin, user, organization, person) {
  const isOwner = organization.owner_id === user.id;
  if (!isOwner && (!person || person.user_id !== user.id || person.organization_id !== organization.id || person.account_status !== "active")) {
    throw new Error("Company access could not be verified.");
  }
  const [{ data: permissions, error: permissionsError }, { data: functions, error: functionsError }] = person ? await Promise.all([
    admin.from("organization_person_permissions").select("*").eq("person_id", person.id).eq("organization_id", organization.id),
    admin.from("organization_person_authorizations").select("*").eq("person_id", person.id).eq("organization_id", organization.id),
  ]) : [{ data: [] }, { data: [] }];
  if (permissionsError || functionsError) throw new Error("Company roles and permissions could not be verified.");
  return {
    user, organization, person, isOwner,
    permissions: permissions || [],
    functions: functions || [],
    isCompanyAdministrator: isCurrentCompanyAdministrator(functions || []),
  };
}

export function organizationModuleAccess(context, moduleKey = null, minimumLevel = "view") {
  const permission = context.permissions.find(item => item.module_key === moduleKey);
  const level = context.isOwner ? "owner" : context.isCompanyAdministrator ? "admin" : moduleKey
    ? permission?.access_level || "none" : "view";
  const allowed = Boolean(context.organization && (!moduleKey || (ranks[level] || 0) >= (ranks[minimumLevel] || 1)));
  return { ...context, level, allowed };
}

export async function requireOrganizationAccess(moduleKey, minimumLevel = "view", next = "/portal/my-access") {
  const context = await getOrganizationAccess(moduleKey, minimumLevel);
  if (!context.user) redirect(`/portal/login?next=${encodeURIComponent(next)}`);
  if (!context.organization || !context.allowed) redirect("/portal/my-access?error=access");
  return context;
}

