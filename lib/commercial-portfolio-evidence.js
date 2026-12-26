import 'server-only';
import Stripe from 'stripe';
import {dateWindow,post,googleToken,collect} from './publication-marketing-evidence';
import {aggregateCheckouts,aggregateInvoices} from './commercial-portfolio.mjs';

async function searchEvidence(site,period,token){
 const data=await post('https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(site)+'/searchAnalytics/query',{startDate:period.from,endDate:period.to,dataState:'final'},token);
 const row=data.rows?.[0];return {state:'available',impressions:row?.impressions??0,clicks:row?.clicks??0};
}
async function analyticsEvidence(property,period,token){
 const url='https://analyticsdata.googleapis.com/v1beta/properties/'+property+':runReport';
 const dates=[{startDate:period.from,endDate:period.to}];
 const limited=data=>data.metadata?.subjectToThresholding||data.metadata?.samplingMetadatas?.length;
 const [totals,events]=await Promise.allSettled([
  post(url,{dateRanges:dates,metrics:[{name:'sessions'},{name:'totalUsers'}]},token),
  post(url,{dateRanges:dates,dimensions:[{name:'eventName'}],metrics:[{name:'eventCount'}],dimensionFilter:{filter:{fieldName:'eventName',inListFilter:{values:['sign_up','begin_checkout','purchase']}}}},token),
 ]);
 if(totals.status!=='fulfilled')throw Error('GA4 totals unavailable');
 if(limited(totals.value))return {state:'limited'};
 const cells=totals.value.rows?.[0]?.metricValues||[];
 const eventCounts=events.status==='fulfilled'&&!limited(events.value)?Object.fromEntries((events.value.rows||[]).filter(r=>['sign_up','begin_checkout','purchase'].includes(r.dimensionValues?.[0]?.value)).map(r=>[r.dimensionValues[0].value,Number(r.metricValues?.[0]?.value||0)])):null;
 return {state:'available',sessions:Number(cells[0]?.value||0),users:Number(cells[1]?.value||0),trackedEvents:eventCounts};
}
async function allPages(list,params){
 let cursor,rows=[];
 for(let page=0;page<4;page++){
  const batch=await list({...params,limit:100,...(cursor?{starting_after:cursor}:{})});
  rows.push(...batch.data);
  if(!batch.has_more)return rows;
  cursor=batch.data.at(-1)?.id;if(!cursor)break;
 }
 return null;
}
export async function portfolioMarketingEvidence(env=process.env){
 const period=dateWindow(),secret=env.PUBLICATION_GOOGLE_SERVICE_ACCOUNT_JSON,site=env.PUBLICATION_SEARCH_CONSOLE_PROPERTY,property=env.PUBLICATION_GA4_PROPERTY_ID;
 const token=secret&&(site||/^\d+$/.test(property||''))?googleToken(secret):null;
 const stripeKey=env.STRIPE_SECRET_KEY;
 const stripe= /^(sk|rk)_live_/.test(stripeKey||'')?new Stripe(stripeKey,{timeout:7500,maxNetworkRetries:0}):null;
 const created={gte:period.start,lt:period.end};
 const [search,analytics,checkouts,invoices]=await Promise.all([
  collect('search',async()=>token&&site?searchEvidence(site,period,await token):{state:'not_connected'}),
  collect('analytics',async()=>token&&/^\d+$/.test(property||'')?analyticsEvidence(property,period,await token):{state:'not_connected'}),
  collect('checkouts',async()=>{if(!stripe)return {state:'not_connected'};const rows=await allPages(p=>stripe.checkout.sessions.list(p),{created,status:'complete'});return rows?aggregateCheckouts(rows):{state:'limited'};}),
  collect('invoices',async()=>{if(!stripe)return {state:'not_connected'};const rows=await allPages(p=>stripe.invoices.list(p),{created,status:'paid'});return rows?aggregateInvoices(rows):{state:'limited'};}),
 ]);
 return {period:{from:period.from,to:period.to},search,analytics,checkouts,invoices};
}
