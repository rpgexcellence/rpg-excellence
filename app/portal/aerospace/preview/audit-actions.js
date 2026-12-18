"use server";
import {pilotContext} from "./access";
export async function getAviationAuditSnapshot(){
 const {db,user,org,access}=await pilotContext("audits");
 async function read(table,columns){
  let cursor=null;const rows=[];
  while(true){
   let q=db.from(table).select(columns).eq("owner_id",user.id).order("id").limit(500);
   if(table==="internal_audits")q=q.eq("organization_id",org.id);
   if(cursor)q=q.gt("id",cursor);
   const {data,error}=await q;
   if(error)throw new Error("Audit data unavailable");
   if(!data?.length)break;
   rows.push(...data);cursor=data[data.length-1].id;
  }
  return rows;
 }
 const [audits,findings]=await Promise.all([
 read("internal_audits","id,audit_reference,title,status,planned_start_at,planned_end_at,actual_end_at,internal_audit_selected_standards(internal_audit_standard_catalogue(display_name))"),
 read("internal_audit_findings","id,audit_id,finding_reference,process_area,aviation_grade,title,status,agreed_date,closure_verified,linked_rca_case_id")
 ]);
 const aviation=audits.filter(a=>(a.internal_audit_selected_standards||[]).some(s=>/AS\s*91(?:00|10|20)|(?:UK|EASA|EU|FAA).*Part\s*(?:21|145)|Part[- ]IS|AQAP|MAA|DAOS|MAOS/i.test(s.internal_audit_standard_catalogue?.display_name||"")));
 const ids=new Set(aviation.map(a=>a.id));
 const scoped=findings.filter(f=>ids.has(f.audit_id)).map(f=>{
   const g=f.aviation_grade;
   const level=g?.level??g?.grade??g?.classification??g;
   return {...f,aviation_grade:["string","number"].includes(typeof level)?String(level):null};
 });
 const linked=[...new Set(scoped.map(f=>f.linked_rca_case_id).filter(Boolean))];
 let actions=null;
 if(access.workspaceGroups.includes("capa")&&linked.length){
   const {data:cases,error}=await db.from("rca_cases").select("id").eq("owner_id",user.id).eq("organization_id",org.id).in("id",linked);
   if(!error&&cases?.length===linked.length){
     const result=await db.from("rca_actions").select("id,case_id,title,effectiveness_result,verified_at,selection_status").eq("owner_id",user.id).in("case_id",linked).limit(1000);
     if(!result.error&&result.data?.length<1000)actions=result.data;
   }
 }
 return {audits:aviation,findings:scoped,actions,asOf:new Date().toISOString().slice(0,10)};
}
