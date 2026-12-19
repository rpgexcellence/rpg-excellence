"use server";
import {pilotContext} from "./access";
import {createAdminClient} from "../../../../lib/supabase/admin";
import {SOURCES,officialLink,validateReview} from "../../../../lib/aviation-regulatory-monitor.mjs";
const LIMIT=300;
export async function getRegulatoryMonitor(){
 const {org}=await pilotContext("audits");
 const db=createAdminClient();
 const [health,observations]=await Promise.all([
  db.from("aviation_regulatory_scan_state").select("source_id,last_attempt_at,last_success_at,status,error,last_count"),
  db.from("aviation_regulatory_observations").select("*",{count:"exact"}).order("observed_at",{ascending:false}).order("id").limit(LIMIT)
 ]);
 if(health.error||observations.error)return {available:false,enabled:false,sources:SOURCES};
 const rows=(observations.data||[]).filter(x=>SOURCES.some(s=>s.id===x.source_id&&officialLink(s,x.publication_url)===x.publication_url));
 const ids=rows.map(x=>x.id),reviews={};
 // Get latest review per observation by stable per-record ordering; never return another organisation's review.
 for(let i=0;i<ids.length;i+=100){
  const {data,error}=await db.from("aviation_regulatory_latest_reviews").select("id,observation_id,decision,rationale,handoff,owner_name,internal_target,linked_reference,reviewed_at").eq("organization_id",org.id).in("observation_id",ids.slice(i,i+100));
  if(error)return {available:false,enabled:false,sources:SOURCES};
  for(const row of data||[])reviews[row.observation_id]=row;
 }
 return {available:true,enabled:process.env.AVIATION_REGULATORY_MONITOR_ENABLED==="true",sources:SOURCES,health:health.data||[],rows:rows.map(x=>({...x,review:reviews[x.id]||null})),total:observations.count??null};
}
export async function recordRegulatoryReview(observationId,input){
 const {org,user}=await pilotContext("audits");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(observationId)))throw Error("Invalid observation");
 const p=validateReview(input),db=createAdminClient();
 const {data:obs,error:lookup}=await db.from("aviation_regulatory_observations").select("id").eq("id",observationId).single();
 if(lookup||!obs)throw Error("Observation unavailable");
 const {error}=await db.from("aviation_regulatory_reviews").insert({organization_id:org.id,observation_id:obs.id,reviewer_id:user.id,decision:p.decision,rationale:p.rationale,handoff:p.handoff,owner_name:p.owner,internal_target:p.target,linked_reference:p.reference});
 if(error)throw Error("Could not save regulatory assessment");
 return {saved:true};
}
