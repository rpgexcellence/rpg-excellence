import test from "node:test";
import assert from "node:assert/strict";
import {dispatchRegulatoryNotifications} from "../lib/aviation-regulatory-dispatch.mjs";
import {latestRules} from "../lib/aviation-regulatory-notifications.mjs";
const TABLE="aviation_regulatory_alerts",HEALTH="aviation_regulatory_notification_health",OBS="aviation_regulatory_observations",RULES="communication_rules",REV="aviation_regulatory_latest_reviews";
// In-memory Supabase contract double: query filtering, unique upsert, atomic status
// claims and exact counts. Separate PGlite tests execute the production triggers.
function fixture(){
 const at="2026-12-21T06:30:00Z",state={[TABLE]:[],[HEALTH]:[],[OBS]:[],[RULES]:[],[REV]:[]};
 let serial=0;
 class Query{
  constructor(table){this.table=table;this.filters=[];this.mode="read";this.slice=[0,Infinity];this.orders=[];this.options={}}
  select(fields,opts={}){this.fields=fields;this.options=opts;return this}
  eq(k,v){this.filters.push(r=>r[k]===v);return this}
  in(k,v){this.filters.push(r=>v.includes(r[k]));return this}
  gt(k,v){this.filters.push(r=>r[k]>v);return this}
  gte(k,v){this.filters.push(r=>r[k]>=v);return this}
  lt(k,v){this.filters.push(r=>r[k]!=null&&r[k]<v);return this}
  order(k,o={}){this.orders.push([k,o.ascending!==false]);return this}
  range(a,b){this.slice=[a,b+1];return this}
  limit(n){this.slice=[0,n];return this}
  maybeSingle(){this.single=true;return this}
  update(v){this.mode="update";this.payload=v;return this}
  upsert(v,opt){this.mode="upsert";this.payload=Array.isArray(v)?v:[v];this.opt=opt;return this}
  then(resolve,reject){try{
   const table=state[this.table];let records=table.filter(r=>this.filters.every(f=>f(r)));
   if(this.mode==="update"){for(const r of records)Object.assign(r,this.payload)}
   if(this.mode==="upsert"){
    records=[];for(const raw of this.payload){const keys=this.opt.onConflict.split(","),existing=table.find(r=>keys.every(k=>r[k]===raw[k]));if(existing){if(!this.opt.ignoreDuplicates){Object.assign(existing,raw);records.push(existing)}}else{const row={id:"row-"+(++serial),created_at:at,status:"pending",...raw};table.push(row);records.push(row)}}
   }
   for(const [k,asc] of [...this.orders].reverse())records.sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(asc?1:-1));
   const count=records.length,rows=structuredClone(records.slice(...this.slice));resolve({data:this.options.head?null:this.single?rows[0]||null:rows,count:this.options.count?count:null,error:null});
  }catch(e){reject(e)}}
 }
 const db={from(t){assert.ok(Object.hasOwn(state,t),t);return new Query(t)}};
 const siteFix=(org,site)=>({id:site,organization_id:org});
 const person=(org,site,role,i)=>({id:org+"p"+i,user:org+"u"+i,email:org+i+"@example.invalid",org,site,sites:[site],roles:[{key:role,sites:[site]}]});
 const makeDir=(org,site)=>({sites:[siteFix(org,site)],people:["aviation_accountable_manager","aviation_safety_manager","aviation_compliance_monitoring_manager"].map((r,i)=>person(org,site,r,i))});
 const dirs={A:makeDir("A","a1"),B:makeDir("B","b1")};
 const rule=(org,site,authority,level,revision=1,stateValue="active")=>({id:org+"r"+revision,organization_id:org,site_id:site,event_key:"regulatory_change",revision,state:stateValue,created_at:"2026-12-19T00:00:00Z",settings:{authorities:[authority],topics:["Unclassified"],coverageByAuthority:{[authority]:[level]}}});
 state[RULES].push(rule("A","a1","FAA","legislation"),rule("B","b1","UK CAA","guidance"));
 const pub=(id,source,kind,change="new",observed_at="2026-12-20T06:30:00Z")=>({id,source_id:source,publication_kind:kind,tags:[],change_kind:change,observed_at});
 state[OBS].push(pub("faa-change","faa-register","Federal Register rule"),pub("uk-change","ukcaa-ors9","CAA decision","revised"),pub("baseline","faa-register","Federal Register rule","baseline"),pub("past","faa-register","Federal Register rule","new","2026-12-18T00:00:00Z"),pub("proposal","faa-register","Consultation / proposal"));
 const mail=[];
 const deps={read:async q=>{const r=await q;if(r.error)throw Error("query error");return r.data},directory:async(_,org)=>structuredClone(dirs[org]),regulatoryPilot:async(_,org)=>Boolean(dirs[org]),activeRegulatoryRules:async(_,org)=>latestRules(state[RULES].filter(r=>!org||r.organization_id===org)),now:()=>new Date(at),send:async(...args)=>{mail.push(args);return "fixture-provider-"+mail.length}};
 return {db,state,dirs,deps,mail,rule,pub,run:()=>dispatchRegulatoryNotifications(db,deps)};
}
test("actual dispatcher creates role-scoped portal alerts and isolated provider receipts for two companies; no baseline, old, excluded or duplicate alerts",async()=>{
 const x=fixture(),r=await x.run();assert.equal(r.status,"Processed");assert.equal(r.queued,6);assert.equal(r.accepted,6);assert.equal(x.mail.length,6);
 for(const row of x.state[TABLE]){assert.equal(row.observation_id,row.organization_id==="A"?"faa-change":"uk-change");assert.equal(row.site_id,row.organization_id==="A"?"a1":"b1");assert.equal(row.status,"accepted");assert.ok(row.provider_id);assert.equal(row.roles.length,1)}
 for(const [to,key,subject,body] of x.mail){assert.match(to,/@example.invalid$/);assert.match(key,/^regulatory-row-/);assert.match(subject,/Regulatory change/);assert.match(body,/portal\/tasks\?run=/);assert.doesNotMatch(body,/faa-change|uk-change/)}
 const second=await x.run();assert.equal(second.queued,0);assert.equal(x.mail.length,6);
});
test("recorded assessment with evidence suppresses new alert for that company only; other company still notified",async()=>{
 const x=fixture();x.state[REV].push({organization_id:"A",observation_id:"faa-change",decision:"Not applicable",linked_reference:"EVID-A"});
 const r=await x.run();assert.equal(r.queued,3);assert.ok(x.state[TABLE].every(a=>a.organization_id==="B"));
});
test("missing evidence does not suppress alert; withdrawn appointment and route pause fail closed",async()=>{
 const x=fixture();x.state[REV].push({organization_id:"A",observation_id:"faa-change",decision:"Not applicable",linked_reference:" "});x.dirs.A.people.pop();
 x.state[RULES].push(x.rule("B","b1","UK CAA","guidance",2,"paused"));
 const r=await x.run();assert.equal(r.queued,2);assert.equal(r.missing,1);assert.match(r.status,/Incomplete/);assert.ok(x.state[TABLE].every(a=>a.organization_id==="A"));
});
test("provider rejection and unknown response are visible, never automatically resent; stale sending becomes uncertain",async()=>{
 const x=fixture();x.deps.send=async(...args)=>{x.mail.push(args);if(args[0].startsWith("A0"))return null;if(args[0].startsWith("A1"))throw Error("simulated timeout");return "accepted"};
 x.state[TABLE].push({id:"stale",organization_id:"A",observation_id:"prior",user_id:"prior",status:"sending",attempted_at:"2026-12-21T06:00:00Z"});
 const r=await x.run();assert.equal(r.failed,2);assert.equal(r.attention,3);assert.match(r.status,/Incomplete/);
 assert.ok(x.state[TABLE].some(a=>a.status==="failed"));assert.equal(x.state[TABLE].filter(a=>a.status==="uncertain").length,2);
 const count=x.mail.length;const second=await x.run();assert.equal(x.mail.length,count);assert.match(second.status,/Incomplete/);assert.equal(x.state[HEALTH].find(h=>h.organization_id==="A").status,"incomplete");
});
test("weekly cadence catches missed nominated day, and backlog visible until next batch",async()=>{
 const x=fixture();x.state[RULES].push({id:"cad",organization_id:"A",site_id:"a1",event_key:"regulatory_schedule",revision:1,state:"active",settings:{frequency:"weekly",weekday:2}});
 const first=await x.run();assert.equal(first.queued,3);assert.ok(x.state[TABLE].every(a=>a.organization_id==="B"));
 x.deps.now=()=>new Date("2026-12-23T06:30:00Z");
 for(let i=0;i<4;i++)x.state[OBS].push(x.pub("extra-"+i,"faa-register","Federal Register rule"));
 const second=await x.run();assert.equal(second.queued,15);assert.equal(second.accepted,10);assert.equal(second.pending,5);assert.match(second.status,/Backlog/);
 const third=await x.run();assert.equal(third.accepted,5);assert.equal(third.pending,0);assert.equal(third.status,"Processed");
});
test("a failed tenant directory lookup does not stop another company's alerts",async()=>{
 const x=fixture();const dir=x.deps.directory;x.deps.directory=async(db,org)=>{if(org==="A")throw Error("directory unavailable");return dir(db,org)};
 const r=await x.run();assert.equal(r.routeErrors,1);assert.equal(r.accepted,3);assert.match(r.status,/Incomplete/);assert.ok(x.state[TABLE].every(a=>a.organization_id==="B"));
});
