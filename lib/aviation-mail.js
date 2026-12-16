import "server-only";
import {getPortalAccess} from "./portal-access";
import {routes,routing,dispatch} from "./aviation-notice.mjs";
export async function pilotAllowed(c){
 return !!(c.isOwner&&(await getPortalAccess(c.user)).platformAdministrator);
}
async function resolve(c){
 const org=c.organization.id,rows=[];
 for(let offset=0;;offset+=500){
  const {data,error}=await c.admin.from("organization_person_authorizations")
   .select("id,organization_id,function_key,status,authorised_at,authorised_by,expires_at,aviation_details,organization_people!inner(organization_id,email,account_status)")
   .eq("organization_id",org).eq("organization_people.organization_id",org).in("function_key",Object.keys(routes))
   .eq("status","authorised").order("id").range(offset,offset+499);
  if(error||!data)throw Error("Routing unavailable");
  rows.push(...data);
  if(data.length<500)break;
 }
 return routing(rows,org,new Date().toISOString().slice(0,10));
}
export async function previewNotice(c){
 try{
  const plan=await resolve(c);
  return {count:plan.recipients.size,missing:plan.missing,invalid:plan.invalid,configured:!!process.env.RESEND_API_KEY};
 }catch{return {error:true}}
}
export async function alertAviation(c,id){
 let summary="Email status unknown. Contact all responsible managers and directors immediately.",audit={error:true};
 try{
  const plan=await resolve(c);
  audit=await dispatch(plan,id,process.env.RESEND_API_KEY,process.env.RPG_ACCESS_EMAIL_FROM||"RPG Excellence <enquiries@rpgexcellence.com>",fetch);
  summary="Email service accepted "+audit.accepted+" of "+plan.recipients.size+" alerts. Delivery is unconfirmed.";
  if(audit.missing.length)summary+=" Missing coverage: "+audit.missing.join(", ")+".";
  if(audit.failed||audit.invalid||audit.missing.length)summary+=" Contact uncovered recipients directly now.";
 }catch{}
 try{
  const {error}=await c.admin.from("incident_events").insert({organization_id:c.organization.id,incident_id:id,event_type:"aviation_notification",summary,event_data:audit});
  if(error)throw error;
 }catch{summary+=" Notification log unavailable."}
 return summary;
}

export async function runExercise(c,id){
 const to="r.pereszczako@sky.com";
 const plan=await resolve(c);
 const roles=plan.recipients.get(to)||[];
 plan.recipients=new Map(roles.length?[[to,roles]]:[]);
 const audit=await dispatch(plan,id,process.env.RESEND_API_KEY,process.env.RPG_ACCESS_EMAIL_FROM||"RPG Excellence <enquiries@rpgexcellence.com>",async(url,opts)=>{
 const msg=JSON.parse(opts.body);
 if(msg.to.length!==1||msg.to[0]!==to||msg.cc||msg.bcc)throw Error("Outside scope");
 return fetch(url,{...opts,body:JSON.stringify({from:msg.from,to:[to],subject:"[TEST ONLY] RPG Excellence | Aviation Level 1 · QA161226",text:"Internal email delivery exercise only. No real incident. No action or regulatory submission required. https://www.rpgexcellence.com/portal/incidents/"+id})});
 });
 await c.admin.from("incident_events").insert({organization_id:c.organization.id,incident_id:id,event_type:"aviation_notification",summary:"TEST ONLY · QA161226 · email provider accepted "+audit.accepted+" of 1. Restricted exercise.",event_data:{...audit,test:true}});
}