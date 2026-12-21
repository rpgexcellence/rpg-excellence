import 'server-only';
import { redirect } from 'next/navigation';
import { getWorkspaceModuleAccess } from './company-workspace';
import { getUserSubscription, hasPlanAccess } from './subscription';

const root = '/portal/internal-audit-actions';

export async function nonconformityWorkspaceSubscription(access) {
  if (!access.organization || !access.user) return null;
  if (!access.switchedCompany) return getUserSubscription(access.user.id);
  const grant = access.permissions.some(permission =>
    permission.module_key === 'nonconformity' &&
    permission.scope_type === 'organisation' &&
    permission.access_level !== 'none',
  );
  if (!grant && !access.isOwner && !access.isCompanyAdministrator) return null;
  const ownerId = access.organization.owner_id;
  const subscription = await getUserSubscription(ownerId);
  if (subscription?.access_source === 'organization_subscription' && subscription.subscriber_owner_id !== ownerId) return null;
  return subscription;
}

export async function requireNonconformityWorkspace() {
  const access = await getWorkspaceModuleAccess('nonconformity', 'view', root);
  if (!access.user) redirect('/portal/login?next=' + encodeURIComponent(root));
  if (!access.allowed || !access.organization) redirect('/portal/my-access?error=access');
  if (access.switchedCompany && !hasPlanAccess(await nonconformityWorkspaceSubscription(access), 'professional')) {
    redirect('/portal/my-access?error=access');
  }
  return access;
}
