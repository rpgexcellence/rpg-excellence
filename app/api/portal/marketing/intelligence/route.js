import {intelligenceContext,loadStudio,saveStudio} from '../../../../../lib/commercial-intelligence-store';
import {summarizeProspects} from '../../../../../lib/commercial-intelligence.mjs';
import {loadCommercialProspects} from '../../../../../lib/commercial-store';
import {microsoftConfiguration} from '../../../../../lib/commercial-microsoft.mjs';
import {connectionDiagnostic} from '../../../../../lib/commercial-portfolio.mjs';
import {portfolioDatabaseSnapshot} from '../../../../../lib/commercial-portfolio-store';
import {portfolioMarketingEvidence} from '../../../../../lib/commercial-portfolio-evidence';
import {linkedinConfiguration} from '../../../../../lib/commercial-linkedin.mjs';
import {publicationMarketingEvidence} from '../../../../../lib/publication-marketing-evidence';
import {PUBLICATIONS} from '../../../../../lib/publications.mjs';
import {createIntelligenceHandlers} from '../../../../../lib/commercial-intelligence-handlers.mjs';

export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=45;
async function attempt(work,fallback){try{return await work();}catch{return fallback;}}
async function diagnostics(ctx){
  const [prospects,microsoft,linkedin,portfolio]=await Promise.all([
    attempt(async()=>summarizeProspects(await loadCommercialProspects(ctx)),{state:'unavailable'}),
    attempt(async()=>{const config=microsoftConfiguration();const {data,error}=await ctx.admin.from('commercial_microsoft_connection').select('id').eq('id','primary').maybeSingle();return connectionDiagnostic({configured:config.configured,stored:Boolean(data),storageReady:!error});},{state:'unavailable'}),
    attempt(async()=>{const {data,error}=await ctx.admin.from('commercial_linkedin_members').select('expires_at').eq('user_id',ctx.user.id).maybeSingle();return connectionDiagnostic({configured:Boolean(linkedinConfiguration()),stored:Boolean(data),expired:Boolean(data&&Date.parse(data.expires_at)<=Date.now()),storageReady:!error});},{state:'unavailable'}),
    attempt(()=>portfolioDatabaseSnapshot(ctx),{asOf:null}),
  ]);
  return {prospects,microsoft,linkedin,portfolio,openai:{state:'disabled',paidCalls:0},search:{state:process.env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON&&process.env.PUBLICATION_SEARCH_CONSOLE_PROPERTY?'configured_not_tested':'configuration_required'},analytics:{state:process.env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON&&/^\d+$/.test(process.env.PUBLICATION_GA4_PROPERTY_ID||'')?'configured_not_tested':'configuration_required'},stripe:{state:/^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY||'')?'configured_not_tested':'configuration_required'},kdp:{state:'manual_only'},scheduler:{state:'manual_only'}};
}
const handlers=createIntelligenceHandlers({intelligenceContext,loadStudio,saveStudio,diagnostics,portfolioMarketingEvidence,publicationMarketingEvidence,publicationSlugs:new Set(Object.values(PUBLICATIONS).map(p=>p.slug))});
export const GET=handlers.GET;
export const POST=handlers.POST;
