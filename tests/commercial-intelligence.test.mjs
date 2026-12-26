import test from 'node:test';
import assert from 'node:assert/strict';
import {AGENTS,WORKSPACES,initialStudioState,applyStudioAction,summarizeProspects,buildAgentRequest,simulateAgent,londonDay} from '../lib/commercial-intelligence.mjs';
import {createIntelligenceHandlers} from '../lib/commercial-intelligence-handlers.mjs';

const now=new Date('2026-12-26T09:00:00Z'), apply=(s,i,id='event')=>applyStudioAction(s,i,{id,now});
const run=(agentId='daily',more={})=>({action:'run',mode:'simulation',agentId,...more});
const settings=(s,more={})=>({action:'settings',paused:s.paused,scheduleEnabled:s.scheduleEnabled,enabled:s.enabled,focus:s.focus,region:s.region,audience:s.audience,channel:s.channel,dailyLimitPence:0,monthlyLimitPence:0,...more});
test('eight specialists and twelve workspaces use a shared, labelled simulation contract',()=>{
 assert.equal(AGENTS.length,8);assert.equal(WORKSPACES.length,12);
 const s=initialStudioState();
 for(const a of AGENTS){const req=buildAgentRequest(a.id,s),out=simulateAgent(req);assert.equal(req.agentId,a.id);assert.equal(out.mode,'simulation');assert.match(out.evidence,/not an AI or research result/);}
 const result=apply(s,run());assert.equal(result.items.length,8);assert.equal(result.runs[0].costPence,0);assert.ok(result.items.every(x=>x.status==='draft'&&x.mode==='simulation'));assert.equal(s.items.length,0);
});
test('same-day daily run is idempotency guarded and depends on London date',()=>{
 const s=apply(initialStudioState(),run());
 assert.throws(()=>apply(s,run(),'second'),/already run today/);
 assert.equal(londonDay(new Date('2026-06-30T23:30:00Z')),'2026-07-01');
});
test('strict zero-spend settings, emergency stop and per-agent controls',()=>{
 const s=initialStudioState();
 assert.throws(()=>apply(s,settings(s,{monthlyLimitPence:100})),/locked at zero/);
 assert.throws(()=>apply(s,run('director',{mode:'live'})),/Live AI is disabled/);
 assert.throws(()=>apply(s,run('director',{mode:'unknown'})),/Live AI is disabled/);
 let next=apply(s,{action:'pause'});assert.equal(next.paused,true);
 assert.throws(()=>apply(next,run()),/paused/);
 next=apply(next,settings(next,{paused:false,enabled:['market']}));
 assert.throws(()=>apply(next,run('director')),/disabled/);assert.equal(apply(next,run()).items.length,1);
 assert.throws(()=>apply(next,settings(next,{enabled:['market','market']})),/Invalid operating/);
});
test('specialist outputs appear in the workspace invoking them; mismatched workspace denied',()=>{
 assert.equal(apply(initialStudioState(),run('seo',{workspace:'publications'})).items[0].workspace,'publications');
 assert.throws(()=>apply(initialStudioState(),run('seo',{workspace:'governance'})),/does not match/);
});
test('manual drafts must be reviewed or rejected with rationale; there is no publish action',()=>{
 const start=apply(initialStudioState(),{action:'create',workspace:'market',title:'Competitor research',body:'Verify public sources.'},'draft');
 assert.throws(()=>apply(start,{action:'archive',itemId:'draft'}),/Review or reject/);
 assert.throws(()=>apply(start,{action:'review',itemId:'draft',decision:'reviewed',note:' '}),/Invalid review note/);
 assert.throws(()=>apply(start,{action:'publish',itemId:'draft'}),/Unsupported action/);
 const reviewed=apply(start,{action:'review',itemId:'draft',decision:'reviewed',note:'Source validation required.'},'review');
 assert.equal(reviewed.items[0].status,'reviewed');assert.equal(reviewed.events[0].label,'Draft reviewed; no publication');
 assert.equal(apply(reviewed,{action:'archive',itemId:'draft'},'archive').items.length,0);
});
test('real register summary reports recorded pipeline, not sales; absent records unavailable',()=>{
 assert.deepEqual(summarizeProspects(null),{state:'unavailable'});
 assert.deepEqual(summarizeProspects([]),{state:'available',companies:0,qualified:0,openOpportunities:0,recordedPipelineGBP:0});
 assert.deepEqual(summarizeProspects([{stage:'Qualified',value:100},{stage:'Won',value:500},{stage:'Proposal',value:'50'}]),{state:'available',companies:3,qualified:1,openOpportunities:2,recordedPipelineGBP:150});
});
function harness(status=200){
 let row={revision:0,state:initialStudioState()},calls=0;
 const handlers=createIntelligenceHandlers({intelligenceContext:async()=>{if(status!==200)throw Object.assign(Error('Access denied'),{status});return {user:{id:'verified-user'}};},loadStudio:async()=>row,saveStudio:async(ctx,expected,state)=>{assert.equal(ctx.user.id,'verified-user');assert.equal(expected,row.revision);row={revision:expected+1,state};return row;},diagnostics:async()=>({openai:{state:'disabled'}}),portfolioMarketingEvidence:async()=>({search:{state:'not_connected'},checkouts:{state:'not_connected'}}),publicationSlugs:new Set(['example-book']),publicationMarketingEvidence:async()=>{calls++;return {search:{state:'not_connected'}};}});
 return {...handlers,calls:()=>calls};
}
const url='https://www.rpgexcellence.com/api/portal/marketing/intelligence';
const post=(body,origin='https://www.rpgexcellence.com')=>new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
test('API gate rejects unauthenticated, unauthorized and unverified-MFA sessions before reads/writes',async()=>{
 for(const status of [401,403,404]){const h=harness(status);assert.equal((await h.GET(new Request(url))).status,status);assert.equal((await h.POST(post(run()))).status,status);assert.equal(h.calls(),0);}
});
test('API guards origin, revisions, malformed payloads, live AI and oversized bodies',async()=>{
 const h=harness();
 assert.equal((await h.POST(post({...run(),expectedRevision:0},'https://attacker.example'))).status,403);
 assert.equal((await h.POST(post({...run('director',{mode:'live'}),expectedRevision:0}))).status,403);
 assert.equal((await h.POST(post({...run(),expectedRevision:5}))).status,409);
 assert.equal((await h.POST(post({action:'create',body:'x'.repeat(17000)}))).status,413);
 const saved=await h.POST(post({...run(),expectedRevision:0}));assert.equal(saved.status,200);
 const result=await saved.json();assert.equal(result.revision,1);assert.equal(result.state.items.length,8);
 assert.equal((await h.POST(post({...run(),expectedRevision:0}))).status,409);
});
test('API evidence uses registered publication slug, returns unavailable faithfully and does not write',async()=>{
 const h=harness();const denied=await h.GET(new Request(url+'?publication=not-registered'));assert.equal(denied.status,400);assert.equal(h.calls(),0);
 const response=await h.GET(new Request(url+'?publication=example-book'));assert.equal(response.status,200);assert.equal((await response.json()).evidence.search.state,'not_connected');assert.equal(h.calls(),1);assert.match(response.headers.get('Cache-Control'),/no-store/);
});

import {schedulerAuthorized,runStudioSchedule} from '../lib/commercial-intelligence-scheduler.mjs';
test('scheduler authenticates, honours opt-in and pause, and runs at most once per UK day',async()=>{
 assert.equal(schedulerAuthorized('Bearer sample','sample'),true);
 for(const [header,secret] of [['','sample'],['Bearer wrong','sample'],['Bearer sample','']])assert.equal(schedulerAuthorized(header,secret),false);
 const enabled={...initialStudioState(),scheduleEnabled:true};const rows=[{user_id:'a',revision:1,state:enabled},{user_id:'b',revision:1,state:{...enabled,paused:true}},{user_id:'c',revision:1,state:initialStudioState()},{user_id:'d',revision:1,state:enabled}];
 const writes=[];const summary=await runStudioSchedule({rows,now,eligible:async id=>id==='a',save:async(id,revision,state)=>writes.push({user_id:id,revision:revision+1,state})});
 assert.deepEqual(summary,{completed:1,skipped:3,failed:0});assert.equal(writes[0].state.items.length,8);
 assert.deepEqual(await runStudioSchedule({rows:writes,now,eligible:async()=>true,save:async()=>assert.fail('Duplicate run')}),{completed:0,skipped:1,failed:0});
});

import {aggregateMembership,aggregateAccounts,aggregateCheckouts,aggregateInvoices,connectionDiagnostic,PORTFOLIO_PRODUCTS} from '../lib/commercial-portfolio.mjs';
test('portfolio supports subscriptions, assessments, training, consultancy, publications, aerospace and partnership',()=>{
 assert.equal(PORTFOLIO_PRODUCTS.length,7);
 assert.ok(WORKSPACES.some(w=>w[0]==='membership'));assert.ok(WORKSPACES.some(w=>w[0]==='products'));
});
test('membership metrics distinguish recorded active status from current entitlement; count distinct current owners only',()=>{
 const rows=[
  {owner_id:'a',plan:'starter',status:'active',current_period_end:'2026-12-01T00:00:00Z'},
  {owner_id:'b',plan:'professional',status:'active',current_period_end:'2027-01-01T00:00:00Z',cancel_at_period_end:true},
  {owner_id:'b',plan:'starter',status:'trialing',trial_end:'2027-01-03T00:00:00Z'},
  {owner_id:'c',plan:'consultant',status:'past_due',current_period_end:'2027-01-01T00:00:00Z'},
 ];
 const m=aggregateMembership(rows,now);assert.equal(m.records,4);assert.equal(m.active,1);assert.equal(m.trialing,1);assert.equal(m.currentOwners,1);assert.equal(m.stale,1);assert.equal(m.cancelAtEnd,1);
 assert.equal(JSON.stringify(m).includes('owner_id'),false);
});
test('account aggregate excludes anonymous and deleted accounts and returns no identifiers',()=>{
 const users=[{id:'secret',created_at:'2026-12-01',email_confirmed_at:'2026-12-02'},{id:'anon',is_anonymous:true},{id:'deleted',deleted_at:'2026-12-03'},{id:'old',created_at:'2026-01-01'}];
 assert.deepEqual(aggregateAccounts(users,now),{state:'available',registered:2,confirmed:1,new30d:1});
});
test('portfolio checkout counts correctly classify guest basket, memberships, scenario training, assessments and unclassified; test and unpaid excluded',()=>{
 const make=(type,more={})=>({livemode:true,status:'complete',mode:'payment',payment_status:'paid',amount_total:1000,currency:'gbp',metadata:{purchase_type:type},...more});
 const result=aggregateCheckouts([make('guest_publication_basket'),make('publication_basket'),make('training_course'),make('scenario_training'),make('standalone_soa'),make('other'),make(null,{mode:'subscription'}),make(null,{mode:'subscription',payment_status:'no_payment_required',amount_total:0}),make('digital_publication',{livemode:false}),make('digital_publication',{payment_status:'unpaid'}),make('digital_publication',{currency:'usd'})]);
 assert.equal(result.paidOrders,8);assert.equal(result.completedSubscriptionCheckouts,2);assert.equal(result.guestPublicationOrders,1);
 assert.equal(result.groups.find(g=>g.category==='publications'&&g.currency==='gbp').grossMinor,2000);
 assert.equal(result.groups.find(g=>g.category==='training').orders,2);
 assert.equal(result.groups.find(g=>g.category==='membership').orders,1);
 assert.equal(result.groups.find(g=>g.category==='assessment').orders,1);
 assert.equal(result.groups.find(g=>g.category==='other').orders,1);
 assert.equal(result.groups.find(g=>g.category==='publications'&&g.currency==='usd').orders,1);
});
test('only positive paid live invoices are counted; currencies remain separate',()=>{
 const make=(more={})=>({livemode:true,status:'paid',currency:'gbp',amount_paid:2000,...more});
 const result=aggregateInvoices([make(),make({currency:'usd'}),make({livemode:false}),make({amount_paid:0}),make({status:'open'}),make({amount_paid:-1})]);assert.equal(result.paidInvoices,2);assert.equal(result.groups.length,2);
});
test('existing Outlook or LinkedIn authorisation is recognised even if preview configuration is absent',()=>{
 assert.deepEqual(connectionDiagnostic({configured:false,stored:true}),{state:'authorised_configuration_required',stored:true,configured:false,expired:false});
 assert.equal(connectionDiagnostic({configured:true,stored:true}).state,'connected');
 assert.equal(connectionDiagnostic({configured:true,stored:true,expired:true}).state,'expired');
 assert.equal(connectionDiagnostic({configured:true,stored:false}).state,'disconnected');
 assert.equal(connectionDiagnostic({configured:true,stored:true,storageReady:false}).state,'storage_required');
});
test('portfolio evidence route is MFA-gated, read-only, and rejects mixed publication and portfolio scopes',async()=>{
 let response=await harness().GET(new Request(url+'?portfolio=1'));assert.equal(response.status,200);assert.equal((await response.json()).portfolioEvidence.search.state,'not_connected');
 assert.equal((await harness(403).GET(new Request(url+'?portfolio=1'))).status,403);
 assert.equal((await harness().GET(new Request(url+'?portfolio=1&publication=example-book'))).status,400);
});

import {canManageCommercialIntegrations,showCommercialIntegrationNavigation} from '../lib/commercial-integration-access.mjs';
import {createCommercialIntegrationHandlers,integrationStatusOnly} from '../lib/commercial-integration-handlers.mjs';
test('commercial integration administration requires both verified RPG identity and platform entitlement; customer admin is excluded',()=>{
 const emails=new Set(['info@rpgexcellence.com','r.pereszczako@sky.com','new-platform@example.com']);
 const user={id:'one',email:'INFO@RPGEXCELLENCE.COM',email_confirmed_at:'2026-01-01'};
 assert.equal(canManageCommercialIntegrations(user,emails),true);
 assert.equal(canManageCommercialIntegrations({...user,email_confirmed_at:null},emails),false);
 assert.equal(canManageCommercialIntegrations({...user,email:'customer@example.com',role:'company_administrator'},emails),false);
 assert.equal(canManageCommercialIntegrations({...user,email:'new-platform@example.com'},emails),false);
 assert.equal(canManageCommercialIntegrations(user,new Set()),false);
 assert.equal(showCommercialIntegrationNavigation({companyAdministrator:true,enterpriseIntegration:true,groups:['administration']}),false);
 assert.equal(showCommercialIntegrationNavigation({platformAdministrator:true,groups:['administration']}),false);
 assert.equal(showCommercialIntegrationNavigation({platformAdministrator:true,groups:['administration','commercial']}),true);
});
test('central diagnostic API rejects unauthorised requests before provider access, exposes only allowlisted status, and never writes',async()=>{
 const url='https://www.rpgexcellence.com/api/portal/company/integrations/commercial';
 let code=401,diagnosticCalls=0,evidenceCalls=0;
 const handlers=createCommercialIntegrationHandlers({
  context:async()=>{if(code!==200)throw Object.assign(Error('sensitive auth details'),{status:code});return {user:{id:'owner'}};},
  diagnostics:async()=>{diagnosticCalls++;return {microsoft:{state:'authorised_configuration_required',stored:true,configured:false,clientSecret:'DO NOT EXPOSE'},openai:{state:'disabled',key:'DO NOT EXPOSE'},extra:{state:'available',token:'DO NOT EXPOSE'}};},
  evidence:async()=>{evidenceCalls++;return {search:{state:'available',clicks:100},analytics:{state:'limited'},checkouts:{state:'not_connected'},invoices:{state:'unavailable',error:'DO NOT EXPOSE'}};},
 });
 for(const status of [401,403,404]){code=status;const result=await handlers.GET(new Request(url+'?check=read-only'));assert.equal(result.status,status);assert.doesNotMatch(await result.text(),/sensitive/);}
 assert.equal(diagnosticCalls,0);assert.equal(evidenceCalls,0);
 code=200;
 let r=await handlers.GET(new Request(url));assert.equal(r.status,200);assert.match(r.headers.get('Cache-Control'),/private, no-store/);const data=await r.json();
 assert.equal(data.integrations.microsoft.stored,true);assert.equal(data.integrations.openai.state,'disabled');assert.equal(data.integrations.extra,undefined);assert.doesNotMatch(JSON.stringify(data),/DO NOT EXPOSE/);
 for(const query of ['?check=send','?check=read-only&check=read-only','?publication=book','?check=read-only&other=1'])assert.equal((await handlers.GET(new Request(url+query))).status,400);
 assert.equal(evidenceCalls,0);
 r=await handlers.GET(new Request(url+'?check=read-only'));assert.equal(r.status,200);assert.deepEqual((await r.json()).checks,{search:{state:'available'},analytics:{state:'limited'},checkouts:{state:'not_connected'},invoices:{state:'unavailable'}});
 assert.equal(evidenceCalls,1);assert.equal(diagnosticCalls,1);assert.equal(handlers.POST,undefined);
 assert.equal(integrationStatusOnly({stripe:{state:'raw secret'}}).stripe.state,'unavailable');
});

import {createLinkedInProfileCheck} from '../lib/commercial-linkedin-diagnostics.mjs';
import {sealLinkedInToken} from '../lib/commercial-linkedin.mjs';
test('LinkedIn live check uses existing encrypted current-member token and read-only identity, without mutation or returning personal data',async()=>{
 const key=Buffer.alloc(32,1),ctx={user:{id:'owner'}};
 const connected={member_id:'member-1',access_token:sealLinkedInToken('secret-token',key,'owner','member-1'),expires_at:'2027-01-01T00:00:00Z'};
 let stored={data:connected,error:null},calls=0,identity='member-1',configured=true,fail=false;
 const check=createLinkedInProfileCheck({configuration:()=>configured?{key}:null,memberConnection:async c=>{assert.equal(c,ctx);return stored;},member:async token=>{calls++;assert.equal(token,'secret-token');if(fail)throw Error('secret response');return {memberId:identity,name:'Private name'};},now:()=>Date.parse('2026-12-26T16:30:00Z')});
 assert.deepEqual(await check(ctx),{state:'available'});assert.equal(calls,1);
 identity='another-member';assert.deepEqual(await check(ctx),{state:'identity_mismatch'});assert.equal(calls,2);
 fail=true;assert.deepEqual(await check(ctx),{state:'unavailable'});assert.equal(calls,3);fail=false;
 stored={data:{...connected,expires_at:'2026-01-01T00:00:00Z'}};assert.deepEqual(await check(ctx),{state:'expired'});
 stored={data:{...connected,expires_at:'not-date'}};assert.deepEqual(await check(ctx),{state:'expired'});
 stored={data:{...connected,access_token:sealLinkedInToken('secret-token',key,'another-user','member-1')}};assert.deepEqual(await check(ctx),{state:'unavailable'});
 stored={data:null};assert.deepEqual(await check(ctx),{state:'disconnected'});
 stored={error:Error('private data')};assert.deepEqual(await check(ctx),{state:'storage_required'});
 configured=false;assert.deepEqual(await check(ctx),{state:'configuration_required'});assert.equal(calls,3);
});
test('LinkedIn diagnostic route is MFA-gated with no publisher or write path; returns status only',async()=>{
 const url='https://www.rpgexcellence.com/api/portal/company/integrations/commercial?check=linkedin';
 let status=401,count=0;
 const handler=createCommercialIntegrationHandlers({context:async()=>{if(status!==200)throw Object.assign(Error(),{status});return {user:{id:'owner'}};},diagnostics:async()=>{throw Error('not expected');},evidence:async()=>{throw Error('not expected');},linkedinProfileCheck:async ctx=>{count++;assert.equal(ctx.user.id,'owner');return {state:'available',access_token:'never expose',name:'never expose'};}});
 for(const s of [401,403,404]){status=s;assert.equal((await handler.GET(new Request(url))).status,s);}
 assert.equal(count,0);status=200;
 const r=await handler.GET(new Request(url));assert.equal(r.status,200);assert.match(r.headers.get('Cache-Control'),/no-store/);const body=await r.json();assert.deepEqual(body.checks,{linkedin:{state:'available'}});assert.doesNotMatch(JSON.stringify(body),/never expose/);assert.equal(count,1);assert.equal(handler.POST,undefined);
 for(const q of ['&check=read-only','&post=yes'])assert.equal((await handler.GET(new Request(url+q))).status,400);assert.equal(count,1);
});
