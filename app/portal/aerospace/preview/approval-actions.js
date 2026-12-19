"use server";
import {pilotContext} from "./access";
import {companyDocumentContext,companyDocumentRows} from "../../../../lib/company-documents";
import {siteToday} from "../../../../lib/zone-policy.mjs";
import {isApprovalCandidate,awaitingApproval} from "./approvals-model.mjs";
export async function getApprovalCapabilitySnapshot(){
 const {org,access}=await pilotContext("evidence");
 const ctx=await companyDocumentContext();
 if(ctx.organization.id!==org.id)throw new Error("Organisation mismatch");
 const {client}=ctx;
 const all=await companyDocumentRows(client,"company_documents","id,series_id,document_number,title,document_type,standard,legacy_standard_text,revision,status,review_date,due_date,owner_person_id,applicability,created_at",q=>q.eq("organization_id",org.id));
 // Join only IDs from the request-scoped, authorised source register.
 async function linked(table,fields,ids,order){
  const rows=[];
  for(let i=0;i<ids.length;i+=100)rows.push(...await companyDocumentRows(client,table,fields,q=>q.in("document_id",ids.slice(i,i+100)),order));
  return rows;
 }
 const ids=all.map(d=>d.id);
 const [tags,catalogue]=await Promise.all([
  linked("company_document_classifications","document_id,classification_key",ids,["document_id","classification_key"]),
  companyDocumentRows(client,"document_classifications","key,label,kind",q=>q,["key"])
 ]);
 const tagMap=new Map(),tagByKey=new Map(catalogue.map(t=>[t.key,t]));
 for(const t of tags){const entry=tagByKey.get(t.classification_key);if(entry)tagMap.set(t.document_id,[...(tagMap.get(t.document_id)||[]),entry])}
 const candidates=all.map(d=>({...d,classifications:(tagMap.get(d.id)||[]).map(t=>t.label),standardLabels:(tagMap.get(d.id)||[]).filter(t=>t.kind==="standard").map(t=>t.label)})).filter(isApprovalCandidate);
 const candidateIds=candidates.map(d=>d.id);
 let reviews=null,siteLinks=null,sites=null,people=null;
 try{reviews=await linked("company_document_reviews","document_id,role,decision,accepted_at",candidateIds,["document_id","person_id","role"])}catch{}
 try{siteLinks=await linked("company_document_sites","document_id,site_id",candidateIds,["document_id","site_id"]);sites=await companyDocumentRows(client,"organization_sites","id,site_name",q=>q.eq("organization_id",org.id))}catch{}
 if(access.workspaceGroups?.includes("people"))try{
  const owners=[...new Set(candidates.map(d=>d.owner_person_id).filter(Boolean))];people=[];
  for(let i=0;i<owners.length;i+=100)people.push(...await companyDocumentRows(client,"organization_people","id,first_name,last_name",q=>q.eq("organization_id",org.id).in("id",owners.slice(i,i+100))));
 }catch{people=null}
 const names=new Map((people||[]).map(p=>[p.id,[p.first_name,p.last_name].filter(Boolean).join(" ")])),siteNames=new Map((sites||[]).map(s=>[s.id,s.site_name])),reviewMap=new Map(),siteMap=new Map();
 for(const r of reviews||[])reviewMap.set(r.document_id,[...(reviewMap.get(r.document_id)||[]),r]);
 for(const r of siteLinks||[])siteMap.set(r.document_id,[...(siteMap.get(r.document_id)||[]),siteNames.get(r.site_id)||"Site name unavailable"]);
 return {name:org.name,today:siteToday("Europe/London"),reviewsAvailable:reviews!==null,sitesAvailable:siteLinks!==null&&sites!==null,ownerNamesAvailable:people!==null,records:candidates.map(d=>({...d,ownerName:names.get(d.owner_person_id)||null,sites:siteMap.get(d.id)||[],sitesKnown:siteLinks!==null&&sites!==null,awaitingApproval:reviews===null?null:awaitingApproval(d,reviewMap.get(d.id)||[])}))};
}
