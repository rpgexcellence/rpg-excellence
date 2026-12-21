import 'server-only';
import { redirect } from 'next/navigation';
import { getWorkspaceModuleAccess } from './company-workspace';
import { requirePlanAccess } from './plan-access';
import { getUserSubscription, hasPlanAccess } from './subscription';

export async function canUseSwitchedInspections(context) {
  const organisationGrant = context.permissions.some(permission =>
    permission.module_key === 'workplace_inspections' &&
    permission.scope_type === 'organisation' &&
    permission.access_level !== 'none',
  );
  if (!organisationGrant && !context.isOwner && !context.isCompanyAdministrator) return false;
  const subscription = await getUserSubscription(context.organization.owner_id);
  if (subscription?.access_source === 'organization_subscription' &&
      subscription.subscriber_owner_id !== context.organization.owner_id) return false;
  return hasPlanAccess(subscription, 'professional');
}

export async function requireWorkspaceInspectionAccess(moduleKey, minimumLevel, destination) {
  const access = await getWorkspaceModuleAccess(moduleKey, minimumLevel, destination);
  if (!access.user) redirect('/portal/login?next=' + encodeURIComponent(destination));
  if (!access.organization || !access.allowed) redirect('/portal/my-access?error=access');
  if (access.switchedCompany) {
    if (!await canUseSwitchedInspections(access)) redirect('/portal/my-access?error=access');
  } else {
    await requirePlanAccess(access.user, 'professional', 'Health and Safety');
  }
  return access;
}
