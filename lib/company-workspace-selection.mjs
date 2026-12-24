const portal = /^\/portal(?:\/|\?|$)/;
const accountFlow = /^\/portal\/(?:login|forgot-password|reset-password|update-password|signup|register|confirm-company-access|workspaces|security)(?:\/|\?|$)/;
const companyFlow = /^\/portal(?:\?|$)|^\/portal\/(?:documents|tasks|my-access|incidents|internal-audit-actions|rca|asset-management|company\/people|information-security\/incidents|health-safety\/(?:workplace-inspections|risk-assessment|actions|permits|moc))(?:\/|\?|$)/;
const powraReadFlow = /^\/portal\/health-safety\/powra(?:\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:\/pdf)?)?(?:\?|$)/i;
const supplierPortfolioFlow = /^\/portal\/suppliers\/portfolio(?:\?|$)/;
const gapFlow = /^\/portal\/(?:history|assessments\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:\/(?:summary|findings|governance|evidence|actions-plan|readiness|management-readiness|report|executive-report(?:\/pdf)?))?)(?:\?|$)/i;
const reportsFlow = /^\/portal\/reports(?:\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/pdf)?(?:\?|$)/i;
const companyId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const WORKSPACE_PATH = '/portal/workspaces';
export const WORKSPACE_COOKIE = 'rpg_company_workspace';

export function workspaceEntry(destination) {
  if (!portal.test(destination) || accountFlow.test(destination)) return destination;
  return workspaceLink(destination);
}

export function workspaceLink(destination) {
  return WORKSPACE_PATH + '?next=' + encodeURIComponent(destination);
}

export function workspaceDestination(destination, secondary) {
  if (secondary) return (companyFlow.test(destination) || powraReadFlow.test(destination) || supplierPortfolioFlow.test(destination) || gapFlow.test(destination) || reportsFlow.test(destination)) ? destination : '/portal';
  return portal.test(destination) && !accountFlow.test(destination) ? destination : '/portal';
}

export function workspaceRequestAllowed(path) {
  return companyFlow.test(path) || powraReadFlow.test(path) || supplierPortfolioFlow.test(path) || gapFlow.test(path) || reportsFlow.test(path) || accountFlow.test(path);
}

export function workspaceCookie(sessionId, organizationId) {
  return sessionId + '.' + organizationId;
}

export function requestedWorkspace(value, sessionId) {
  if (!sessionId || !value?.startsWith(sessionId + '.')) return null;
  const requested = value.slice(sessionId.length + 1);
  return companyId.test(requested) ? requested : null;
}

export function workspaceOptions(owned, memberships, reservedCompanyId, defaultId) {
  const choices = new Map();
  for (const organization of owned) {
    if (organization.id === reservedCompanyId && organization.id !== defaultId) continue;
    choices.set(organization.id, { id: organization.id, name: organization.name, owner: true });
  }
  for (const { organizations: organization } of memberships) {
    if (!organization || choices.has(organization.id) || organization.id === reservedCompanyId) continue;
    choices.set(organization.id, { id: organization.id, name: organization.name, owner: false });
  }
  return [...choices.values()].sort((first, second) => Number(second.id === defaultId) - Number(first.id === defaultId) || first.name.localeCompare(second.name, 'en-GB'));
}
