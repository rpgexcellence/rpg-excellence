import {classify} from "./aviation-roles.mjs";
export const routes={
 aviation_accountable_manager:"Accountable Manager",
 aviation_safety_manager:"Safety Manager",
 aviation_compliance_monitoring_manager:"Compliance Monitoring Manager",
 incident_director:"Incident Director Approver",
 site_director:"Site Director"
};
export const decisions=["Already submitted","Will report within 72 hours","Urgent review needed","Reporting overdue","Assessed as not reportable"];
export function utc(s){
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s))return null;
 const d=new Date(s+"Z");
 return Number.isFinite(+d)&&d.toISOString().slice(0,16)===s?d:null;
}
export function checkpoint(fd,now=Date.now()){
 const value=k=>String(fd.get(k)||"").trim();
 const authority=value("av_authority"),finding=value("av_finding"),decision=value("av_decision");
 const aware=utc(value("av_aware"));
 if(!["UK CAA","EASA","Other competent authority","To confirm"].includes(authority)||!["No finding / pending assessment","Level 1","Level 2"].includes(finding)||!decisions.includes(decision))throw Error("Complete the aviation classification and reporting decision.");
 if(!aware||+aware>now)throw Error("Enter a valid organisation awareness time in UTC, no later than now.");
 const due=new Date(+aware+72*3600000);
 if(decision===decisions[1]&&+due<=now)throw Error("The 72-hour point has passed. Select Reporting overdue or confirm submission.");
 const result={authority,finding,decision,aware:aware.toISOString(),due:due.toISOString()};
 if(decision===decisions[0]){
  const sent=utc(value("av_sent")),reference=value("av_reference");
  if(!sent||sent<aware||+sent>now||!reference||reference.length>120)throw Error("Enter the ECCAIRS2 reference and submission time between awareness and now.");
  Object.assign(result,{sent:sent.toISOString(),reference,late:sent>due});
 }
 if(decision===decisions[4]){
  const reason=value("av_reason");
  if(reason.length<5||reason.length>500)throw Error("Record why reporting was assessed as unnecessary.");
  result.reason=reason;
 }
 return result;
}
export function routing(rows,org,today){
 const recipients=new Map(),covered=new Set();
 let invalid=0;
 for(const a of rows){
  const p=a.organization_people;
  if(a.organization_id!==org||!Object.hasOwn(routes,a.function_key)||p?.organization_id!==org||classify(a,p,today)!=="current")continue;
  const email=String(p.email||"").trim().toLowerCase();
  if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)){invalid++;continue}
  covered.add(a.function_key);
  if(!recipients.has(email))recipients.set(email,[]);
  recipients.get(email).push(a.function_key);
 }
 return {recipients,invalid,missing:Object.keys(routes).filter(k=>!covered.has(k)).map(k=>routes[k])};
}
export async function dispatch(plan,incident,key,from,send){
 const outcomes=await Promise.all([...plan.recipients].map(async ([to,roles],i)=>{
  try{
   if(!key)throw Error("Mail unavailable");
   const response=await send("https://api.resend.com/emails",{
    method:"POST",signal:AbortSignal.timeout(8000),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"aviation-"+incident+"-"+i},
    body:JSON.stringify({from,to:[to],subject:"RPG Excellence | Urgent aviation reporting review",
     text:"An aviation reporting checkpoint needs immediate attention. Confirm reporting status and applicable deadlines with the responsible team now. This email does not submit a report to any authority. Sign in with authorised access at https://www.rpgexcellence.com/portal/incidents/"+incident})
   });
   if(response.ok&&(await response.json()).id)return {roles,accepted:true};
  }catch{}
  return {roles,accepted:false};
 }));
 return {outcomes,accepted:outcomes.filter(x=>x.accepted).length,failed:outcomes.filter(x=>!x.accepted).length,invalid:plan.invalid,missing:plan.missing};
}
