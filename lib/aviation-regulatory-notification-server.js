import "server-only";
import {getUserSubscription} from "./subscription";
import {aviationOwnerEntitlement} from "./aviation-commercial-access.mjs";
import {directory,read,sendMail} from "./communication-server";
import {REGULATORY_EVENT,latestRules,recipients} from "./aviation-regulatory-notifications.mjs";
const TABLE="aviation_regulatory_alerts";
const HEALTH="aviation_regulatory_notification_health";
const PAGE=100;
async function pages(query,limit=2000){
 const rows=[];
 for(let offset=0;offset<limit;offset+=PAGE){
  const page=await read(query().range(offset,offset+PAGE-1));
  rows.push(...page);if(page.length<PAGE)return rows;
 }
 throw Error("Regulatory notification query limit reached");
}
export async function activeRegulatoryRules(db,org){
 const q=()=>{let query=db.from("communication_rules").select("id,organization_id,site_id,event_key,revision,state,settings,created_at").eq("event_key",REGULATORY_EVENT).neq("state","draft").gt("revision",0).order("revision",{ascending:false}).order("id");return org?query.eq("organization_id",org):query};
 return latestRules(await pages(q));
}
export async function regulatoryPilot(db,org){
 const owner=await read(db.from("organizations").select("owner_id").eq("id",org).maybeSingle());
 return !!owner?.owner_id&&aviationOwnerEntitlement(await getUserSubscription(owner.owner_id),owner.owner_id);
}
export async function regulatoryAlertSummary(db,org){
 if(!await regulatoryPilot(db,org))return {available:false,rules:[]};
 const [rules,data,health]=await Promise.all([activeRegulatoryRules(db,org),db.from(TABLE).select("id,status,ack_at").eq("organization_id",org).limit(1000),db.from(HEALTH).select("last_attempt_at,status,detail").eq("organization_id",org).maybeSingle()]);
 if(data.error||health.error)return {available:false,rules};
 const rows=data.data||[];
 return {available:true,rules,health:health.data||null,pending:rows.filter(r=>!r.ack_at).length,accepted:rows.filter(r=>r.status==="accepted").length,failed:rows.filter(r=>["failed","uncertain","suppressed"].includes(r.status)).length,loaded:rows.length};
}
export async function regulatoryAlertsForUser(db,org,user,id=null,pendingOnly=false){
 let q=db.from(TABLE).select("id,organization_id,site_id,rule_id,observation_id,person_id,user_id,roles,status,ack_at,created_at,aviation_regulatory_observations!inner(id,source_id,title,publication_url,publication_kind,change_kind,observed_at)").eq("organization_id",org).eq("user_id",user).order("created_at",{ascending:false});
 if(id)q=q.eq("id",id);
 if(pendingOnly)q=q.is("ack_at",null);
 const {data,error}=await q.limit(200);if(error)return {available:false,rows:[]};
 const rows=data||[];if(!rows.length)return {available:true,rows:[]};
 if(!await regulatoryPilot(db,org))return {available:true,rows:[]};
 const {sites,people}=await directory(db,org,"regulatory");
 return {available:true,rows:rows.filter(a=>{
   const site=sites.find(s=>s.id===a.site_id);if(!site)return false;
   return recipients(people,site).people.some(p=>p.id===a.person_id&&p.user===user);
 })};
}
// The only live adapter; tests inject an isolated directory and provider.
import {dispatchRegulatoryNotifications as dispatch} from "./aviation-regulatory-dispatch.mjs";
export async function dispatchRegulatoryNotifications(db,{send=sendMail}={}){
 return dispatch(db,{send,directory,read,regulatoryPilot,activeRegulatoryRules});
}
