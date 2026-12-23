import 'server-only';
import { cache } from 'react';
import { getUserSubscription, hasPlanAccess } from './subscription';

const companyOwnerSubscription = cache(getUserSubscription);

export async function companyModuleSubscription(context, moduleKey, plan) {
  const { organization, user, person, permissions, isOwner, isCompanyAdministrator } = context;
  if (!organization?.owner_id || !user?.id) return null;
  if (!isOwner) {
    if (person?.user_id !== user.id || person.organization_id !== organization.id ||
        person.account_status !== 'active' || person.account_type !== 'system') return null;
    const grant = permissions.some(permission =>
      permission.organization_id === organization.id && permission.person_id === person.id &&
      permission.module_key === moduleKey && permission.scope_type === 'organisation' &&
      ['view', 'contribute', 'review', 'approve', 'admin'].includes(permission.access_level)
    );
    if (!grant && !isCompanyAdministrator) return null;
  }
  const subscription = await companyOwnerSubscription(organization.owner_id);
  return subscription?.access_source !== 'organization_subscription' && hasPlanAccess(subscription, plan)
    ? subscription : null;
}
