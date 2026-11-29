export async function loadAuditDepartments(supabase, organizationIds) {
  if (!organizationIds.length) return [];
  const [departments, links] = await Promise.all([
    supabase.from("organization_departments").select("id,organization_id,code,name,all_sites,status")
      .in("organization_id", organizationIds).order("name"),
    supabase.from("organization_department_sites").select("department_id,site_id").in("organization_id", organizationIds),
  ]);
  if (departments.error || links.error) throw new Error((departments.error || links.error).message);
  const sitesByDepartment = new Map();
  for (const { department_id, site_id } of links.data || []) {
    const sites = sitesByDepartment.get(department_id) || [];
    sites.push(site_id);
    sitesByDepartment.set(department_id, sites);
  }
  return (departments.data || []).map((department) => ({
    ...department,
    siteIds: sitesByDepartment.get(department.id) || [],
  }));
}

export function applicableAuditDepartments(departments, profileId) {
  return departments.filter((department) =>
    department.status === "active" && (department.all_sites || department.siteIds.includes(profileId)),
  );
}

export function programmeAuditDepartments(departments, sites) {
  const coveredIds = new Set(sites.flatMap((site) => {
    const assigned = new Set(site.department_ids || []);
    return applicableAuditDepartments(departments, site.organization_site_id)
      .filter((department) => assigned.has(department.id))
      .map((department) => department.id);
  }));
  return departments.filter((department) => coveredIds.has(department.id));
}

export async function auditDepartmentFieldsAvailable(supabase) {
  const { error } = await supabase.from("internal_audit_programme_sites").select("department_ids").limit(0);
  if (["42703", "PGRST204"].includes(error?.code)) return false;
  if (error) throw new Error(error.message);
  return true;
}
