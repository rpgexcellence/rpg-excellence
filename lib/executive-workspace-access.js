import "server-only";
import { canAccessExecutiveWorkspace, isExecutiveWorkspaceMember } from "./executive-workspace";
import { createAdminClient } from "./supabase/admin";

export async function executiveWorkspaceMode(context) {
  if (!canAccessExecutiveWorkspace(context)) return "none";
  const { user, organization, isOwner } = context;
  const admin = createAdminClient();
  let { person } = context;
  if (isOwner) {
    const { data } = await admin.from("organization_people")
      .select("user_id,organization_id,account_type,account_status")
      .eq("organization_id", organization.id)
      .eq("user_id", user.id)
      .eq("account_type", "system")
      .eq("account_status", "active")
      .limit(1)
      .maybeSingle();
    if (!data) return "view";
    person = data;
  }
  return executiveWorkspacePersonMode(admin, organization, person);
}

export async function executiveWorkspacePersonMode(admin, organization, person) {
  const isMember = isExecutiveWorkspaceMember(person, organization.id);
  if (!isMember) {
    return person?.user_id && person.user_id === organization.owner_id ? "view" : "none";
  }

  const { data } = await admin.from("executive_workspace_editors")
    .select("user_id")
    .eq("organization_id", organization.id)
    .eq("user_id", person.user_id)
    .maybeSingle();
  return data ? "edit" : "view";
}
