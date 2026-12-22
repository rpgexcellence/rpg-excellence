"use server";
import {pilotContext} from "./access";
import {createAdminClient} from "../../../../lib/supabase/admin";
import {classification,selectAviationFindings} from "./findings-model.mjs";
export async function getAviationAuditSnapshot(includeFindingDetails=false){
 const {db:sessionDb,user,org,access,ownerId,profile}=await pilotContext("audits");
 const delegated=profile.level!=="owner",db=delegated?createAdminClient():sessionDb;
 async function read(table,columns){
  let cursor=null;const rows=[];
  while(true){
   let q=db.from(table).select(columns).eq("owner_id",ownerId).order("id").limit(500);
   if(table==="internal_audits"||delegated)q=q.eq("organization_id",org.id);
   if(cursor)q=q.gt("id",cursor);
   const {data,error}=await q;
   if(error)throw new Error("Audit data unavailable");
   if(!data?.length)break;
   rows.push(...data);cursor=data[data.length-1].id;
  }
  return rows;
 }
 async function batches(table,columns,key,ids,filter){
  const rows=[];
  for(let i=0;i<ids.length;i+=100){
   let cursor=null;
   while(true){
    let q=db.from(table).select(columns).eq("owner_id",ownerId).in(key,ids.slice(i,i+100)).order("id").limit(500);
    if(filter)q=filter(q);if(cursor)q=q.gt("id",cursor);
    const result=await q;if(result.error||!Array.isArray(result.data))return null;
    if(!result.data.length)break;
    rows.push(...result.data);cursor=result.data[result.data.length-1].id;
   }
  }
  return rows;
 }
 const [audits,findings]=await Promise.all([
 read("internal_audits","id,audit_reference,title,status,planned_start_at,planned_end_at,actual_end_at,internal_audit_selected_standards(internal_audit_standard_catalogue(display_name))"),
 read("internal_audit_findings",includeFindingDetails===true?"id,organization_id,audit_id,source_audit_id,finding_reference,process_area,aviation_grade,finding_type,title,status,agreed_date,closure_verified,closure_verified_at,linked_rca_case_id,responsible_owner_name,created_at,closed_at,source_type,source_category":"id,audit_id,finding_reference,process_area,aviation_grade,title,status,agreed_date,closure_verified,linked_rca_case_id")
 ]);
 const aviation=audits.filter(a=>(a.internal_audit_selected_standards||[]).some(s=>/AS\s*91(?:00|10|20)|(?:UK|EASA|EU|FAA).*Part\s*(?:21|145)|Part[- ]IS|AQAP|MAA|DAOS|MAOS/i.test(s.internal_audit_standard_catalogue?.display_name||"")));
 const ids=new Set(aviation.map(a=>a.id));
 const project=f=>{const {organization_id,...rest}=f;const g=f.aviation_grade;const oldLevel=g?.level??g?.grade??g?.classification??g;return {...rest,...(includeFindingDetails===true?{regulatory:classification(g)}:{}),aviation_grade:["string","number"].includes(typeof oldLevel)?String(oldLevel):null}};
 const scoped=findings.filter(f=>ids.has(f.audit_id)).map(project);
 // The workspace also includes same-company explicit Part-145 findings and question handoffs; other owner records never enter this cohort.
 const regulatoryFindings=includeFindingDetails===true?selectAviationFindings(findings,ids,org.id).map(project):scoped;
 const linked=[...new Set(regulatoryFindings.map(f=>f.linked_rca_case_id).filter(Boolean))];
 let findingCapa=linked.length?null:[],findingActions=linked.length?null:[],actions=null;
 if(access.workspaceGroups.includes("capa")&&linked.length){
  findingCapa=await batches("rca_cases","id,case_reference,title,status,case_type,capa_current_stage,current_discipline,target_close_date","id",linked,q=>q.eq("organization_id",org.id));
  if(findingCapa&&findingCapa.length===linked.length){
   findingActions=await batches("rca_actions","id,case_id,title,effectiveness_result,verified_at,selection_status","case_id",linked);
   if(findingActions){
    const originalIds=new Set(scoped.map(f=>f.linked_rca_case_id).filter(Boolean));
    actions=findingActions.filter(a=>originalIds.has(a.case_id));
   }
  }
 }
 if(includeFindingDetails!==true)return {audits:aviation,findings:scoped,actions,asOf:new Date().toISOString().slice(0,10)};
 const assignments=await batches("internal_audit_action_access","id,finding_id","finding_id",regulatoryFindings.map(f=>f.id),q=>q.eq("assignee_user_id",user.id));
 const mine=new Set((assignments||[]).map(a=>a.finding_id));
 return {audits:aviation,findings:scoped,regulatoryFindings:regulatoryFindings.map(f=>({...f,mine:mine.has(f.id)})),findingCapa,findingActions,assignmentAvailable:assignments!==null,actions,asOf:new Date().toISOString().slice(0,10)};
}
