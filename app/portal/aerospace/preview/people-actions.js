"use server";
import {pilotContext} from "./access";
import {createAdminClient} from "../../../../lib/supabase/admin";
import {lookup,frameworks,scoped} from "../../../../lib/aviation-roles.mjs";
export async function getAviationPeopleSnapshot(){
 const {db,org}=await pilotContext("people");
 async function read(table,columns){
  const rows=[];
  while(true){
   let q=db.from(table).select(columns).eq("organization_id",org.id).order("id").limit(500);
   if(rows.length)q=q.gt("id",rows.at(-1).id);
   const {data,error}=await q;
   if(error||!data)throw new Error("Personnel records unavailable");
   if(!data.length)break;
   rows.push(...data);
  }
  return rows;
 }
 const [people,authorizations,settings]=await Promise.all([
  read("organization_people","id,first_name,last_name,position,account_status,manager_person_id,functional_manager_person_id,deputy_person_id"),
  read("organization_person_authorizations","id,person_id,function_key,status,standards_scope,authorised_at,authorised_by,expires_at,competence_evidence,aviation_details,updated_at"),
  createAdminClient().from("aviation_role_requirements").select("role_key,applicability,requirement").eq("organization_id",org.id)
 ]);
 if(settings.error)throw new Error("Requirements unavailable");
 const ids=new Set(people.map(p=>p.id));
 return {organization:org,people,requirements:settings.data,authorizations:authorizations.filter(a=>ids.has(a.person_id)&&scoped(a)),asOf:new Date().toISOString().slice(0,10)};
}
export async function saveCoverage(form){
 const {org,user}=await pilotContext("people");
 const val=k=>String(form.get(k)||"").trim();
 const keys=[...new Set(form.getAll("role"))].sort();
 if(!keys.length||keys.some(k=>!lookup(k)))return "Select at least one position.";
 const input={keys};
 if(val("mode")==="coverage"){
  input.applicability=val("applicability");
  if(!["Review","Applicable","Excluded"].includes(input.applicability))return "Choose applicability.";
  if(keys.length===1&&form.has("requirement"))input.requirement=val("requirement").slice(0,1000);
 }else{
  const status=val("status"),person=val("person"),deputy=val("deputy")||null;
  if(!person||person===deputy||keys.length!==1)return "Choose a person and a different deputy.";
  if(!["proposed","authorised","expired","suspended","withdrawn"].includes(status))return "Choose a valid status.";
  const scope=[...new Set(form.getAll("framework"))];
  if(scope.some(x=>!frameworks.includes(x)))return "Invalid framework.";
  const details=Object.fromEntries(["effective","reference","acceptance","restrictions","review","independence"].map(k=>[k,val(k).slice(0,1000)]));
  if(!["Review","Not required","Pending","Accepted","Rejected"].includes(details.acceptance))return "Check acceptance.";
  const expiry=val("expiry")||null;
  if(expiry&&expiry<details.effective)return "Expiry must follow the effective date.";
  if(status==="authorised"&&(!val("evidence")||!scope.length||!details.effective||!details.reference||!["Accepted","Not required"].includes(details.acceptance)||expiry&&expiry<new Date().toISOString().slice(0,10)))return "Authorisation requires current dates, competence evidence, scope, a reference and confirmed acceptance or Not required.";
  Object.assign(input,{person,deputy,status,details,expiry,frameworks:scope,evidence:val("evidence").slice(0,1000),version:val("version")||null});
 }
 const {error}=await createAdminClient().rpc("save_aviation_coverage",{p_org:org.id,p_actor:user.id,p_input:input});
 return error?"Could not save. Refresh and check applicability, staff status and concurrent edits.":"";
}
