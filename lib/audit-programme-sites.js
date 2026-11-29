// The programme owns audit scope. The Administration register owns site identity.
export async function loadAuditSiteProfiles(supabase, organizationIds) {
  if (!organizationIds.length) return [];
  const { data, error } = await supabase.from("organization_sites")
    .select("id,organization_id,site_reference,site_name,country,status")
    .in("organization_id", organizationIds)
    .order("site_name");
  if (error) throw new Error(error.message);
  return data || [];
}

export function withAuditSiteProfile(site, profile) {
  if (!profile) return site;
  return { ...site, site_code: profile.site_reference, site_name: profile.site_name, country: profile.country };
}

export async function auditSiteLinksAvailable(supabase) {
  const { error } = await supabase.from("internal_audit_programme_sites")
    .select("organization_site_id").limit(0);
  if (["42703", "PGRST204"].includes(error?.code)) return false;
  if (error) throw new Error(error.message);
  return true;
}

export async function resolveAuditSiteProfile(supabase, programme, id, existingId) {
  if (!id && !existingId) return null;
  if (existingId && id && existingId !== id) throw new Error("This location is already linked to a Site Profile.");
  const profiles = await loadAuditSiteProfiles(supabase, [programme.organization_id]);
  const profile = profiles.find((item) => item.id === (existingId || id));
  if (!profile || (!existingId && profile.status !== "active")) {
    throw new Error("Select an active Site Profile for this programme's organisation.");
  }
  return profile;
}
