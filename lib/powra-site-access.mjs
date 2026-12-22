export function powraSiteAccess(context) {
  const { user, organization, person, permissions } = context || {};
  if (!user?.id || !organization?.id || person?.user_id !== user.id ||
      person.organization_id !== organization.id || person.account_type !== 'system' ||
      person.account_status !== 'active' || !person.site_id) return null;

  const granted = permissions?.some(permission =>
    permission.organization_id === organization.id && permission.person_id === person.id &&
    permission.module_key === 'powra_supervision' && permission.access_level === 'view' &&
    permission.scope_type === 'site'
  );
  return granted ? { companyId: organization.id, siteId: person.site_id } : null;
}
