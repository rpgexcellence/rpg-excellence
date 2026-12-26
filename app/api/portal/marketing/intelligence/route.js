import {intelligenceContext,loadStudio,saveStudio} from '../../../../../lib/commercial-intelligence-store';
import {summarizeProspects} from '../../../../../lib/commercial-intelligence.mjs';
import {loadCommercialProspects} from '../../../../../lib/commercial-store';
import {microsoftStatus} from '../../../../../lib/commercial-microsoft-store';
import {memberConnection} from '../../../../../lib/commercial-linkedin-store';
import {linkedinConfiguration} from '../../../../../lib/commercial-linkedin.mjs';
import {publicationMarketingEvidence} from '../../../../../lib/publication-marketing-evidence';
import {PUBLICATIONS} from '../../../../../lib/publications.mjs';
import {createIntelligenceHandlers} from '../../../../../lib/commercial-intelligence-handlers.mjs';

export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=45;
async function attempt(work,fallback){try{return await work();}catch{return fallback;}}
async function diagnostics(ctx){
  const [prospects,microsoft,linkedin]=await Promise.all([
    attempt(async()=>summarizeProspects(await loadCommercialProspects(ctx)),{state:'unavailable'}),
    attempt(async()=>{const status=await microsoftStatus(ctx);return {state:!status.databaseReady?'storage_required':!status.configured?'configuration_required':status.connected?'connected':'disconnected'};},{state:'unavailable'}),
    attempt(async()=>{if(!linkedinConfiguration())return {state:'configuration_required'};const {data,error}=await memberConnection(ctx);return {state:error?'storage_required':!data?'disconnected':Date.parse(data.expires_at)>Date.now()?'connected':'expired'};},{state:'unavailable'}),
  ]);
  return {prospects,microsoft,linkedin,openai:{state:'disabled',paidCalls:0},search:{state:process.env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON&&process.env.PUBLICATION_SEARCH_CONSOLE_PROPERTY?'configured_not_tested':'configuration_required'},analytics:{state:process.env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON&&/^\d+$/.test(process.env.PUBLICATION_GA4_PROPERTY_ID||'')?'configured_not_tested':'configuration_required'},stripe:{state:/^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY||'')?'configured_not_tested':'configuration_required'},kdp:{state:'manual_only'},scheduler:{state:'manual_only'}};
}
const handlers=createIntelligenceHandlers({intelligenceContext,loadStudio,saveStudio,diagnostics,publicationMarketingEvidence,publicationSlugs:new Set(Object.values(PUBLICATIONS).map(p=>p.slug))});
export const GET=handlers.GET;
export const POST=handlers.POST;
