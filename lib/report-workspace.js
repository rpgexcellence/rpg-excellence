import 'server-only';
import { redirect } from 'next/navigation';
import { getWorkspaceModuleAccess } from './company-workspace';
import { companyModuleSubscription } from './company-module-entitlement';

export const reportsRoot = '/portal/reports';

export function reportWorkspaceSubscription(context) {
  return companyModuleSubscription(context, 'reports', 'starter');
}

export async function requireReportWorkspace(destination = reportsRoot) {
  const access = await getWorkspaceModuleAccess('reports', 'view', destination);
  if (!access.user) redirect('/portal/login?next=' + encodeURIComponent(destination));
  if (access.organization && (!access.allowed || !await reportWorkspaceSubscription(access))) {
    redirect('/portal/my-access?error=access');
  }
  return { ...access, companyReports: Boolean(access.organization && (access.switchedCompany || !access.isOwner)) };
}
