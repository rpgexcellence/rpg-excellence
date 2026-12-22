import 'server-only';
import { redirect } from 'next/navigation';
import { requireSelectedCompanyWorkspace } from './company-workspace';
import { getOrganizationAccess, organizationModuleAccess } from './organization-access';
import { getUserSubscription, hasPlanAccess } from './subscription';

export const capaRoot = '/portal/rca';

export async function switchedCapaSubscription(context) {
  if (!context?.organization || !context.user) return null;
  const grant = context.permissions.some(permission =>
    permission.organization_id === context.organization.id &&
    permission.person_id === context.person?.id &&
    permission.module_key === 'capa_8d' &&
    permission.scope_type === 'organisation' &&
    permission.access_level !== 'none',
  );
  if (!grant && !context.isOwner && !context.isCompanyAdministrator) return null;
  const ownerId = context.organization.owner_id;
  const subscription = await getUserSubscription(ownerId);
  if (subscription?.access_source === 'organization_subscription' &&
      subscription.subscriber_owner_id !== ownerId) return null;
  return subscription;
}

export async function requireCapaCompanyAccess(minimum = 'view', plan = 'professional') {
  const selected = await requireSelectedCompanyWorkspace(capaRoot);
  const current = selected?.access ?? await getOrganizationAccess();
  if (!current.organization || (!selected && current.isOwner)) return null;
  const access = organizationModuleAccess(current, 'capa_8d', minimum);
  if (!access.allowed) redirect('/portal/my-access?error=access');
  const subscription = await switchedCapaSubscription(access);
  if (!hasPlanAccess(subscription, plan)) redirect('/portal/my-access?error=access');
  return { access, subscription };
}
