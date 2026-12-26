import 'server-only';
import {intelligenceContext} from './commercial-intelligence-store';
import {getRpgPlatformAdministratorEmails} from './subscription';
import {canManageCommercialIntegrations} from './commercial-integration-access.mjs';
import {studioError} from './commercial-intelligence.mjs';
export async function commercialIntegrationContext(){
 const ctx=await intelligenceContext();
 if(!canManageCommercialIntegrations(ctx.user,getRpgPlatformAdministratorEmails()))throw studioError('Commercial integrations unavailable to this account.',404);
 return ctx;
}
