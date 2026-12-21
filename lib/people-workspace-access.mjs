export function canAdministerCompanyPeople(access) {
  if (!access?.user || !access.organization) return false;
  if (access.isOwner) return true;
  return access.isCompanyAdministrator === true && access.permissions.some(permission =>
    permission.organization_id === access.organization.id &&
    permission.person_id === access.person?.id &&
    permission.module_key === 'people_access' &&
    permission.access_level === 'admin' &&
    permission.scope_type === 'organisation',
  );
}
