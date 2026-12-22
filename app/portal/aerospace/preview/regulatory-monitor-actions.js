"use server";
import {pilotContext,appointmentAllowed} from "./access";
import {aviationNativeWriteAllowed} from "../../../../lib/aviation-commercial-access.mjs";
const REVIEW_ROLES=["aviation_accountable_manager","aviation_compliance_monitoring_manager","aviation_safety_manager"];
import {createAdminClient} from "../../../../lib/supabase/admin";
import {SOURCES,officialLink,validateReview} from "../../../../lib/aviation-regulatory-monitor.mjs";
import {regulatoryAlertSummary} from "../../../../lib/aviation-regulatory-notification-server";
import {screenedChange} from "../../../../lib/aviation-regulatory-notifications.mjs";
import {runRegulatoryScan} from "../../../../lib/aviation-regulatory-scan-job.mjs";
import {MANUAL_EVENTS,coverageFor} from "../../../../lib/aviation-global-frameworks.mjs";
const LIMIT=300;
export async function scanRegulatorySources(){
 const {user,access}=await pilotContext("audits");
 if(!access.platformAdministrator)throw Error("Platform administrator required to run the shared scan");
 return runRegulatoryScan(createAdminClient(),{origin:"administrator",actor:user.id});
}
export async function getRegulatoryMonitor(){
 const ctx=await pilotContext("audits");
 const {org,access,profile}=ctx;
 const canReview=aviationNativeWriteAllowed(profile,"audits","review")&&await appointmentAllowed(ctx,REVIEW_ROLES);
 const db=createAdminClient();
 const [health,observations,baseline,manual,sites]=await Promise.all([
  db.from("aviation_regulatory_scan_state").select("source_id,last_attempt_at,last_success_at,status,error,last_count"),
  db.from("aviation_regulatory_observations").select("*",{count:"exact"}).in("change_kind",["new","revised"]).order("observed_at",{ascending:false}).order("id").limit(LIMIT),
  db.from("aviation_regulatory_observations").select("*",{count:"exact"}).eq("change_kind","baseline").order("observed_at",{ascending:false}).order("id").limit(LIMIT),
  db.from("communication_rules").select("id,site_id,settings,created_at").eq("organization_id",org.id).in("event_key",MANUAL_EVENTS).eq("state","active").order("created_at",{ascending:false}).limit(50),
  db.from("organization_sites").select("id,site_name").eq("organization_id",org.id)
 ]);
 if(health.error||observations.error||baseline.error)return {available:false,enabled:false,sources:SOURCES};
 const rows=[...(observations.data||[]),...(baseline.data||[])].filter(x=>SOURCES.some(s=>s.id===x.source_id&&officialLink(s,x.publication_url)===x.publication_url));
 const ids=rows.map(x=>x.id),reviews={};
 // Get latest review per observation by stable per-record ordering; never return another organisation's review.
 for(let i=0;i<ids.length;i+=100){
  const {data,error}=await db.from("aviation_regulatory_latest_reviews").select("id,observation_id,decision,rationale,handoff,owner_name,internal_target,linked_reference,reviewed_at").eq("organization_id",org.id).in("observation_id",ids.slice(i,i+100));
  if(error)return {available:false,enabled:false,sources:SOURCES};
  for(const row of data||[])reviews[row.observation_id]=row;
 }
 let notifications={available:false,rules:[]};
 try{notifications=await regulatoryAlertSummary(db,org.id)}catch{}
 const {rules,...delivery}=notifications;
 const name=id=>sites.data?.find(s=>s.id===id)?.site_name||"Site reference "+id;
 const siteScopes=rules.map(r=>({site:name(r.site_id),frameworks:(r.settings?.authorities||[]).map(key=>({key,levels:coverageFor(key,r.settings)}))}));
 return {canReview,canScan:access.platformAdministrator===true,siteScopes,manualAvailable:!manual.error,manualChecks:(manual.data||[]).map(r=>({...r,site:name(r.site_id)})),notifications:{...delivery,activeRules:rules.length},available:true,enabled:process.env.AVIATION_REGULATORY_MONITOR_ENABLED==="true",sources:SOURCES,health:health.data||[],rows:rows.map(x=>({...x,candidate:rules.some(r=>screenedChange(x,r)),review:reviews[x.id]||null})),total:observations.count!=null&&baseline.count!=null?observations.count+baseline.count:null};
}
export async function recordRegulatoryReview(observationId,input){
 const ctx=await pilotContext("audits","review");
 const {org,user}=ctx;
 if(!await appointmentAllowed(ctx,REVIEW_ROLES))throw Error("Current company-wide aviation management appointment required");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(observationId)))throw Error("Invalid observation");
 const p=validateReview(input),db=createAdminClient();
 const {error}=await db.rpc("record_aviation_regulatory_review",{p_org:org.id,p_actor:user.id,p_observation:observationId,p_decision:p.decision,p_rationale:p.rationale,p_handoff:p.handoff,p_owner:p.owner,p_target:p.target,p_reference:p.reference});
 if(error)throw Error("Could not save regulatory assessment");
 return {saved:true};
}
