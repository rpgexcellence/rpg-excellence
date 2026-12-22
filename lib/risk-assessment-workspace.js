import 'server-only';
import { redirect } from 'next/navigation';
import { getWorkspaceModuleAccess } from './company-workspace';
import { getUserSubscription, hasPlanAccess } from './subscription';

export const riskAssessmentRoot = '/portal/health-safety/risk-assessment';

export async function canUseSwitchedRiskModule(context, requiredPlan = 'starter') {
  const company = context.organization;
  if (!company || !context.user) return false;
  const member = context.person;
  const grant = member?.account_type === 'system' && member.account_status === 'active' &&
    context.permissions.some(permission =>
      permission.organization_id === company.id && permission.person_id === member.id &&
      permission.module_key === 'risk_management' && permission.scope_type === 'organisation' &&
      ['view', 'contribute', 'review', 'approve', 'admin'].includes(permission.access_level)
    );
  if (!context.isOwner && !grant && !context.isCompanyAdministrator) return false;

  const subscription = await getUserSubscription(company.owner_id);
  return subscription?.access_source !== 'organization_subscription' && hasPlanAccess(subscription, requiredPlan);
}

export function canUseSwitchedRiskAssessments(context) {
  return canUseSwitchedRiskModule(context);
}

export async function requireRiskModuleAccess(minimum, destination, requiredPlan) {
  const access = await getWorkspaceModuleAccess('risk_management', minimum, destination);
  if (!access.user) redirect('/portal/login?next=' + encodeURIComponent(destination));
  if (!access.allowed || !access.organization ||
      (access.switchedCompany && !await canUseSwitchedRiskModule(access, requiredPlan))) {
    redirect('/portal/my-access?error=access');
  }
  return access;
}

export function requireRiskAssessmentAccess(minimum, destination = riskAssessmentRoot) {
  return requireRiskModuleAccess(minimum, destination, 'starter');
}

export function requireMocWorkspaceAccess(minimum, destination = '/portal/health-safety/moc') {
  return requireRiskModuleAccess(minimum, destination, 'professional');
}
