import 'server-only';
import { redirect } from 'next/navigation';
import { requireSelectedCompanyWorkspace } from './company-workspace';
import { getUserSubscription, hasPlanAccess } from './subscription';
import { powraSiteAccess } from './powra-site-access.mjs';

export async function switchedPowraSite(context) {
  const scope = powraSiteAccess(context);
  if (!scope) return null;
  const ownerId = context.organization.owner_id;
  const subscription = await getUserSubscription(ownerId);
  if (subscription?.access_source === 'organization_subscription') return null;
  return hasPlanAccess(subscription, 'professional') ? scope : null;
}

export async function requireSwitchedPowraSite(destination) {
  const selected = await requireSelectedCompanyWorkspace(destination);
  if (!selected?.secondary) return null;
  const scope = await switchedPowraSite(selected.access);
  if (!scope) redirect('/portal/my-access?error=access');
  return scope;
}
