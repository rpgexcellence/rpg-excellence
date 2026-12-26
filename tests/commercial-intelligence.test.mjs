import test from 'node:test';
import assert from 'node:assert/strict';
import {AGENTS,WORKSPACES,initialStudioState,applyStudioAction,summarizeProspects,buildAgentRequest,simulateAgent,londonDay} from '../lib/commercial-intelligence.mjs';
import {createIntelligenceHandlers} from '../lib/commercial-intelligence-handlers.mjs';

const now=new Date('2026-12-26T09:00:00Z'), apply=(s,i,id='event')=>applyStudioAction(s,i,{id,now});
const run=(agentId='daily',more={})=>({action:'run',mode:'simulation',agentId,...more});
const settings=(s,more={})=>({action:'settings',paused:s.paused,scheduleEnabled:s.scheduleEnabled,enabled:s.enabled,focus:s.focus,region:s.region,audience:s.audience,channel:s.channel,dailyLimitPence:0,monthlyLimitPence:0,...more});
test('eight specialists and ten workspaces use a shared, labelled simulation contract',()=>{
 assert.equal(AGENTS.length,8);assert.equal(WORKSPACES.length,10);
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
 const handlers=createIntelligenceHandlers({intelligenceContext:async()=>{if(status!==200)throw Object.assign(Error('Access denied'),{status});return {user:{id:'verified-user'}};},loadStudio:async()=>row,saveStudio:async(ctx,expected,state)=>{assert.equal(ctx.user.id,'verified-user');assert.equal(expected,row.revision);row={revision:expected+1,state};return row;},diagnostics:async()=>({openai:{state:'disabled'}}),publicationSlugs:new Set(['example-book']),publicationMarketingEvidence:async()=>{calls++;return {search:{state:'not_connected'}};}});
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
