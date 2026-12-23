import 'server-only';
import { getUserSubscription, hasPlanAccess } from './subscription';

export const supplierPortfolioPath = '/portal/suppliers/portfolio';

export async function supplierPortfolioSubscription(context) {
  const { organization, user, person, permissions, isOwner, isCompanyAdministrator } = context;
  if (!organization?.owner_id || !user?.id) return null;
  if (!isOwner) {
    if (person?.user_id !== user.id || person.organization_id !== organization.id ||
        person.account_status !== 'active' || person.account_type !== 'system') return null;
    const explicitGrant = permissions.some(permission =>
      permission.organization_id === organization.id && permission.person_id === person.id &&
      permission.module_key === 'supplier_assurance' && permission.scope_type === 'organisation' &&
      ['view', 'contribute', 'review', 'approve', 'admin'].includes(permission.access_level)
    );
    if (!explicitGrant && !isCompanyAdministrator) return null;
  }
  const subscription = await getUserSubscription(organization.owner_id);
  return subscription?.access_source !== 'organization_subscription' && hasPlanAccess(subscription, 'professional')
    ? subscription : null;
}
