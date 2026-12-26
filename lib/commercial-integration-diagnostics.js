import 'server-only';
import {microsoftConfiguration} from './commercial-microsoft.mjs';
import {linkedinConfiguration} from './commercial-linkedin.mjs';
import {connectionDiagnostic} from './commercial-portfolio.mjs';

async function attempt(work){try{return await work();}catch{return {state:'unavailable'};}}
export async function commercialIntegrationDiagnostics(ctx,env=process.env){
 const [microsoft,linkedin]=await Promise.all([
  attempt(async()=>{const config=microsoftConfiguration(env);const {data,error}=await ctx.admin.from('commercial_microsoft_connection').select('id').eq('id','primary').maybeSingle();return connectionDiagnostic({configured:config.configured,stored:Boolean(data),storageReady:!error});}),
  attempt(async()=>{const {data,error}=await ctx.admin.from('commercial_linkedin_members').select('expires_at').eq('user_id',ctx.user.id).maybeSingle();return connectionDiagnostic({configured:Boolean(linkedinConfiguration(env)),stored:Boolean(data),expired:Boolean(data&&Date.parse(data.expires_at)<=Date.now()),storageReady:!error});}),
 ]);
 return {microsoft,linkedin,openai:{state:'disabled',paidCalls:0},search:{state:env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON&&env.PUBLICATION_SEARCH_CONSOLE_PROPERTY?'configured_not_tested':'configuration_required'},analytics:{state:env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON&&/^\d+$/.test(env.PUBLICATION_GA4_PROPERTY_ID||'')?'configured_not_tested':'configuration_required'},stripe:{state:/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY||'')?'configured_not_tested':'configuration_required'},kdp:{state:'manual_only'},scheduler:{state:'manual_only'}};
}
