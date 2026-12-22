"use server";
import {prepare,attach,bucket} from "./attachments";
import {pilotContext} from "./access";
import {createAdminClient} from "../../../../lib/supabase/admin";
import {lookup,frameworks,scoped} from "../../../../lib/aviation-roles.mjs";
export async function getAviationPeopleSnapshot(){
 const {db,org,profile,ctx}=await pilotContext("people");
 const canAdmin=profile.level==="owner"||profile.level==="admin"&&ctx.isCompanyAdministrator===true;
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
 const [people,authorizations,sites,documents,settings]=await Promise.all([
  read("organization_people","id,first_name,last_name,position,account_status,manager_person_id,functional_manager_person_id,deputy_person_id"),
  read("organization_person_authorizations","id,person_id,function_key,status,standards_scope,authorised_at,authorised_by,expires_at,competence_evidence,aviation_details,updated_at"),
  read("organization_sites","id,site_reference,site_name,status"),
  read("company_documents","id,document_number,revision,title,status"),
  createAdminClient().from("aviation_role_requirements").select("role_key,applicability,requirement").eq("organization_id",org.id)
 ]);
 if(settings.error)throw new Error("Requirements unavailable");
 const ids=new Set(people.map(p=>p.id));
 return {canAdmin,organization:org,people,sites,documents,requirements:settings.data,authorizations:authorizations.filter(a=>ids.has(a.person_id)&&scoped(a)),asOf:new Date().toISOString().slice(0,10)};
}
export async function saveCoverage(form){
 const {org,user,db,profile,ctx}=await pilotContext("people","admin");
 if(profile.level!=="owner"&&!ctx.isCompanyAdministrator)throw Error("Company Super Administrator required");
 const val=k=>String(form.get(k)||"").trim();
 const keys=[...new Set(form.getAll("role"))].sort();
 if(!keys.length||keys.some(k=>!lookup(k)))return "Select at least one position.";
 const input={keys};let pending=[];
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
  const sites=[...new Set(form.getAll("site"))],docs=[...new Set(form.getAll("document"))];
  if([sites,docs].some(ids=>ids.length>100||ids.some(id=>!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(id))))return "Select up to 100 valid records per list.";
  const {data:prior,error:failure}=await db.from("organization_person_authorizations").select("aviation_details").eq("organization_id",org.id).eq("person_id",person).eq("function_key",keys[0]).maybeSingle();
  if(failure)return "Cannot verify previous scope. Refresh and try again.";
  const old=prior?.aviation_details||{};
  if(!form.has("linksVersion")&&(old.site_ids?.length||old.document_ids?.length))return "Refresh to load linked records before saving.";
  async function verify(table,ids,state,original){
   if(!ids.length)return [];
   const {data,error}=await db.from(table).select("id,status").eq("organization_id",org.id).in("id",ids);
   if(error||ids.some(id=>!data?.some(x=>x.id===id&&x.status===state)&&!original?.includes(id)))return null;
   return data.filter(x=>x.status===state);
  }
  const active=await verify("organization_sites",sites,"active",old.site_ids);
  const current=await verify("company_documents",docs,"current",old.document_ids);
  if(!active||!current)return "Site or evidence unavailable. Refresh and select active sites and current documents.";
  details.site_ids=sites;
  details.document_ids=docs;
  details.attachments=[...(old.attachments||[])];
  pending=await prepare(form.getAll("attachment").filter(x=>typeof x!=="string"&&(x.name||x.size)));
  if(!pending)return "Choose up to 10 PDF, PNG or JPEG files totalling at most 4 MB.";
  const notes=val("evidence").slice(0,1000);
  if(status==="authorised"){
   const missing=[];
   if(!scope.length)missing.push("regulatory framework");
   if(!details.effective)missing.push("effective date");
   if(!details.reference)missing.push("appointment reference");
   if(!notes&&!current.length&&!pending.length&&!details.attachments.length)missing.push("competence notes or current evidence");
   if(!["Accepted","Not required"].includes(details.acceptance))missing.push("authority acceptance (Accepted or Not required)");
   if(expiry&&expiry<new Date().toISOString().slice(0,10))missing.push("unexpired end date");
   if(active.length!==sites.length)missing.push("remove inactive sites");
   if(missing.length)return "Check the following before authorising — "+missing.join(", ")+".";
  }
  Object.assign(input,{person,deputy,status,details,expiry,frameworks:scope,evidence:notes,version:val("version")||null});
 }
 const admin=createAdminClient(),paths=[];
 if(input.person&&["proposed","authorised"].includes(input.status)){
  const {data:role,error:readError}=await admin.from("aviation_role_requirements").select("applicability").eq("organization_id",org.id).eq("role_key",keys[0]).maybeSingle();
  if(readError)return "Unable to verify position applicability. Check the register before retrying.";
  if(role?.applicability!=="Applicable")return "Mark the position applicable above before saving this appointment.";
 }
 async function clean(){if(paths.length)await admin.storage.from(bucket).remove(paths)}
 if(pending.length){
  let ok=false;
  try{ok=await attach(admin,org.id,input,pending,paths)}catch{}
  if(!ok){await clean();return "Evidence upload failed. Check the files and retry. No appointment changes saved."}
 }
 const {error}=await admin.rpc("save_aviation_coverage",{p_org:org.id,p_actor:user.id,p_input:input});
 if(error?.code&&/^[A-Z0-9]{5}$/.test(error.code))await clean();
 const reasons={"Review applicability":"Applicability changed. Reload the position and confirm applicability.","Refresh before saving":"Another edit changed this appointment. Reload before saving.","Invalid person":"Select an active person in your organisation.","Invalid deputy":"Choose a different active deputy."};
 if(error&&Object.hasOwn(reasons,error.message))return reasons[error.message];
 return error?"Could not save. Refresh and check applicability, staff status and concurrent edits.":"";
}
