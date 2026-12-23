import 'server-only';
import { redirect } from 'next/navigation';
import { getWorkspaceModuleAccess } from './company-workspace';
import { companyModuleSubscription } from './company-module-entitlement';

export const securityIncidentRoot = '/portal/information-security/incidents';

export function securityIncidentSubscription(context) {
  return companyModuleSubscription(context, 'information_security', 'professional');
}

export async function requireSecurityIncidentAccess(minimum = 'view', destination = securityIncidentRoot) {
  const access = await getWorkspaceModuleAccess('information_security', minimum, destination);
  if (!access.user) redirect('/portal/login?next=' + encodeURIComponent(destination));
  if (!access.organization || !access.allowed ||
      (access.switchedCompany && !await securityIncidentSubscription(access))) {
    redirect('/portal/my-access?error=access');
  }
  return access;
}
