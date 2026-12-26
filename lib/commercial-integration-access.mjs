import {commercialAccess} from './commercial-access.mjs';
export const COMMERCIAL_INTEGRATIONS_PATH='/portal/company/integrations/commercial';
// A company administrator entitlement is not a platform commercial entitlement.
export function canManageCommercialIntegrations(user,platformEmails){
 return commercialAccess(user)&&platformEmails.has(String(user.email).trim().toLowerCase());
}
export function showCommercialIntegrationNavigation(access){
 return Boolean(access?.platformAdministrator&&access.groups?.includes('commercial'));
}
