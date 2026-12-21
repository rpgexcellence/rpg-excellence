// The actual dispatch core is dependency-injected for isolated testing; no production network access in tests.
import {REGULATORY_EVENT,potentialChange,recipients,alertRows} from "./aviation-regulatory-notifications.mjs";
import {CADENCE_EVENT,DEFAULT_CADENCE,latestCadences,cadenceDue} from "./aviation-regulatory-cadence.mjs";
const TABLE="aviation_regulatory_alerts",HEALTH="aviation_regulatory_notification_health",PAGE=100;
// Scheduled scanner is the only automated dispatcher. Rules are explicit IMS opt-ins.
export async function dispatchRegulatoryNotifications(db,{send,directory,read,regulatoryPilot,activeRegulatoryRules,now=()=>new Date()}={}){
 const pages=async(query,limit=2000)=>{const rows=[];for(let offset=0;offset<limit;offset+=PAGE){const page=await read(query().range(offset,offset+PAGE-1));rows.push(...page);if(page.length<PAGE)return rows}throw Error("Regulatory notification query limit reached")};
 let queued=0,accepted=0,failed=0,missing=0,suppressed=0,storage=false,routeErrors=0,pending=0,attention=0;
 const stats=new Map(),started=now().toISOString();
 async function health(status,detail){
  await Promise.all([...stats].map(async ([org,stat])=>{
   let remaining=0,unresolved=0;
   if(status!=="running"){
    for(const [statuses,kind] of [[["pending"],"pending"],[["sending","failed","uncertain","suppressed"],"attention"]]){
     const result=await db.from(TABLE).select("id",{count:"exact",head:true}).eq("organization_id",org).in("status",statuses);
     if(result.error||result.count==null)throw Error("Delivery status count unavailable");
     if(kind==="pending")remaining=result.count;else unresolved=result.count;
    }
    pending+=remaining;attention+=unresolved;
   }
   const outcome=status==="incomplete"||stat.failed||stat.missing||stat.suppressed||stat.routeErrors||remaining||unresolved?"incomplete":status;
   await read(db.from(HEALTH).upsert({organization_id:org,last_attempt_at:started,status:outcome,detail:detail||stat.failed+" failed / unknown this run; "+stat.missing+" missing role(s); "+stat.suppressed+" suppressed this run; "+(stat.routeErrors||0)+" routing error(s); "+remaining+" queued; "+unresolved+" historical or in-flight records need attention."},{onConflict:"organization_id"}));
  }));
 }
 try{
  const probe=await db.from(TABLE).select("id").limit(1);if(probe.error)return {status:"Storage unavailable",queued,accepted,failed,missing};
  storage=true;
  const allRules=await activeRegulatoryRules(db),rules=[],eligibility=new Map();
  for(const rule of allRules){
   if(!eligibility.has(rule.organization_id))eligibility.set(rule.organization_id,await regulatoryPilot(db,rule.organization_id));
   if(eligibility.get(rule.organization_id))rules.push(rule);
  }
  const cadenceRows=rules.length?await pages(()=>db.from("communication_rules").select("organization_id,site_id,event_key,revision,state,settings").eq("event_key",CADENCE_EVENT).eq("state","active").gt("revision",0).order("revision",{ascending:false}).order("id")):[];
  const cadences=latestCadences(cadenceRows);
  const dirs=new Map(),ruleMap=new Map(rules.map(r=>[r.id,r]));
  for(const r of rules)stats.set(r.organization_id,{failed:0,missing:0,suppressed:0});
  await health("running","Dispatch in progress");
  const getDir=async org=>{if(!dirs.has(org))dirs.set(org,await directory(db,org,"regulatory"));return dirs.get(org)};
  for(const rule of rules){try{
   const {sites,people}=await getDir(rule.organization_id),site=sites.find(s=>s.id===rule.site_id);
   if(!site){missing+=3;stats.get(rule.organization_id).missing+=3;continue}
   const gap=recipients(people,site).missing.length;missing+=gap;stats.get(rule.organization_id).missing+=gap;
   const observations=await pages(()=>db.from("aviation_regulatory_observations").select("id,source_id,tags,publication_kind,change_kind,observed_at").in("change_kind",["new","revised"]).gte("observed_at",rule.created_at).order("observed_at").order("id"));
   const cadence=cadences.get(rule.organization_id+":"+rule.site_id)||DEFAULT_CADENCE;
   const matching=observations.filter(o=>potentialChange(o,rule)&&cadenceDue(o,cadence,now()));
   const reviewed=new Set();
   for(let i=0;i<matching.length;i+=100){
    const results=await read(db.from("aviation_regulatory_latest_reviews").select("observation_id,decision,linked_reference").eq("organization_id",rule.organization_id).in("observation_id",matching.slice(i,i+100).map(o=>o.id)));
    results.filter(r=>r.decision!=="Further assessment required"&&String(r.linked_reference||"").trim()).forEach(r=>reviewed.add(r.observation_id));
   }
   const entries=alertRows(matching,rule,people,site,reviewed);
   for(let i=0;i<entries.length;i+=100){
    const saved=await read(db.from(TABLE).upsert(entries.slice(i,i+100),{onConflict:"organization_id,observation_id,user_id",ignoreDuplicates:true}).select("id"));
    queued+=saved.length;
   }
  }catch{routeErrors++;stats.get(rule.organization_id).routeErrors=(stats.get(rule.organization_id).routeErrors||0)+1}}
  // A one-time lease prevents concurrent jobs from sending the same alert.
  // Indeterminate provider responses are recorded, not automatically resent.
  const due=await read(db.from(TABLE).select("*").eq("status","pending").order("created_at").limit(10));
  await Promise.all(due.map(async job=>{try{
   const rule=ruleMap.get(job.rule_id);
   if(!stats.has(job.organization_id))stats.set(job.organization_id,{failed:0,missing:0,suppressed:0});
   // An inactive/obsolete route is suppressed without querying a departed tenant's directory.
   if(!rule||rule.organization_id!==job.organization_id||rule.site_id!==job.site_id){
    await read(db.from(TABLE).update({status:"suppressed"}).eq("id",job.id).eq("status","pending"));suppressed++;stats.get(job.organization_id).suppressed++;return;
   }
   const {sites,people}=await directory(db,job.organization_id,"regulatory"),site=sites.find(s=>s.id===job.site_id);
   const person=site?recipients(people,site).people.find(p=>p.user===job.user_id&&p.id===job.person_id):null;
   const {data:obs,error:observationError}=await db.from("aviation_regulatory_observations").select("id,source_id,tags,publication_kind,change_kind,observed_at").eq("id",job.observation_id).maybeSingle();
   if(observationError)throw Error("Observation unavailable");
   if(!person||!job.roles?.every(r=>person.matched.includes(r))||!potentialChange(obs,rule)){
    await read(db.from(TABLE).update({status:"suppressed"}).eq("id",job.id).eq("status","pending"));suppressed++;if(stats.has(job.organization_id))stats.get(job.organization_id).suppressed++;return;
   }
   const latest=await activeRegulatoryRules(db,job.organization_id);
   if(!latest.some(r=>r.id===rule.id)){
    await read(db.from(TABLE).update({status:"suppressed"}).eq("id",job.id).eq("status","pending"));suppressed++;if(stats.has(job.organization_id))stats.get(job.organization_id).suppressed++;return;
   }
   const claimed=await read(db.from(TABLE).update({status:"sending",attempted_at:now().toISOString()}).eq("id",job.id).eq("status","pending").select("id"));
   if(!claimed.length)return;
   // No regulatory text or user/company details in email. Reveal public source in signed-in inbox.
   try{
    const provider=await send(person.email,"regulatory-"+job.id,"RPG Excellence | Regulatory change for assessment","A potentially relevant regulatory publication has changed. Sign in to review the source, determine applicability and record objective evidence. No compliance or legal applicability decision has been made. https://www.rpgexcellence.com/portal/tasks?run="+job.id+"#alerts");
    await read(db.from(TABLE).update({status:provider?"accepted":"failed",provider_id:provider||null}).eq("id",job.id).eq("status","sending"));
    if(provider)accepted++;else {failed++;if(stats.has(job.organization_id))stats.get(job.organization_id).failed++;}
   }catch{
    await read(db.from(TABLE).update({status:"uncertain"}).eq("id",job.id).eq("status","sending"));
    failed++;if(stats.has(job.organization_id))stats.get(job.organization_id).failed++;
   }
  }catch{routeErrors++;const stat=stats.get(job.organization_id);if(stat)stat.routeErrors=(stat.routeErrors||0)+1}}));
  // Stale in-flight rows are explicitly uncertain, never silently retried.
  await read(db.from(TABLE).update({status:"uncertain"}).eq("status","sending").lt("attempted_at",new Date(now().getTime()-10*60000).toISOString()));
  await health("processed",null);
  return {status:pending?"Backlog — further dispatch required":attention||failed||missing||suppressed||routeErrors?"Incomplete — inspect notification health":"Processed",queued,accepted,failed,missing,suppressed,pending,attention,routeErrors};
 }catch{try{await health("incomplete","Dispatch incomplete; inspect routing and delivery records.")}catch{}return {status:storage?"Incomplete — inspect notification health":"Storage unavailable",queued,accepted,failed,missing,suppressed}}
}
