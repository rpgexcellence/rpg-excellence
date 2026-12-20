import "server-only";
import {dispatchRegulatoryNotifications} from "./aviation-regulatory-notification-server.js";
import {SOURCES,fetchListing} from "./aviation-regulatory-monitor.mjs";

// Invocation is restricted by the caller (CRON_SECRET or existing administrator pilot).
// The database lease coordinates both entry points, including concurrent deployments.
export async function runRegulatoryScan(db,{origin,actor=null}){
 const {data:started,error:claimError}=await db.rpc("claim_aviation_regulatory_scan",{p_origin:origin,p_actor:actor});
 if(claimError)throw Error("Regulatory scanner storage unavailable");
 if(!started)return {status:"Rate limited",message:"A regulatory scan was started within the last five minutes. Refresh the source health or retry later."};
 const results=await Promise.all(SOURCES.map(async source=>{
  let items=null,err=null;
  try{items=await fetchListing(source)}catch(e){err=String(e?.message||"Source unavailable").slice(0,200)}
  try{
   const {data,error}=await db.rpc("record_aviation_regulatory_scan",{p_source:source.id,p_started:started,p_items:items,p_error:err});
   if(error)return {source:source.id,status:"Persistence failed"};
   return {source:source.id,status:err?"Scan failed":"Recorded",observations:data,entries:items?.length??0};
  }catch{return {source:source.id,status:"Persistence failed"}}
 }));
 const notifications=origin==="scheduled"?await dispatchRegulatoryNotifications(db):null;
 return {notifications,status:results.every(x=>x.status==="Recorded")?"Completed":"Incomplete",started,results};
}
