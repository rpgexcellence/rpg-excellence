"use server";
import {createClient} from "../../../../lib/supabase/server";
export async function getAviationAuditSnapshot(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user) throw new Error("Authentication required");
 async function read(table,columns){
  let cursor=null;const rows=[];
  while(true){
   let q=db.from(table).select(columns).eq("owner_id",user.id).order("id").limit(500);
   if(cursor)q=q.gt("id",cursor);
   const {data,error}=await q;
   if(error)throw new Error("Audit data unavailable");
   if(!data?.length)break;
   rows.push(...data);cursor=data[data.length-1].id;
  }
  return rows;
 }
 const [audits,findings]=await Promise.all([
 read("internal_audits","id,audit_reference,title,status,planned_start_at,planned_end_at,internal_audit_selected_standards(internal_audit_standard_catalogue(display_name))"),
 read("internal_audit_findings","id,audit_id,finding_reference,title,status,agreed_date,closure_verified,linked_rca_case_id")
 ]);
 const aviation=audits.filter(a=>(a.internal_audit_selected_standards||[]).some(s=>/AS\s*91(?:00|10|20)|(?:UK|EASA|EU|FAA).*Part\s*(?:21|145)|Part[- ]IS|AQAP|MAA|DAOS|MAOS/i.test(s.internal_audit_standard_catalogue?.display_name||"")));
 const ids=new Set(aviation.map(a=>a.id));
 return {audits:aviation,findings:findings.filter(f=>ids.has(f.audit_id)),asOf:new Date().toISOString().slice(0,10)};
}
