"use server";
import {pilotContext,appointmentAllowed} from "./access";
import {aviationNativeWriteAllowed} from "../../../../lib/aviation-commercial-access.mjs";
import {baselineFor,readMatrix,isExpositionOwnerContext} from "./exposition-matrix.mjs";
import {companyDocumentContext,companyDocumentRows} from "../../../../lib/company-documents";
import {createAdminClient} from "../../../../lib/supabase/admin";

import {linkedSnapshot,latestAuthoringSnapshots,releaseEvidence,expositionWorkflow} from "./exposition-release-model.mjs";
import {coverValidated} from "./exposition-cover-model.mjs";
import {templateFor,validationProgress} from "./exposition-builder-model.mjs";
const SNAP="draft_id,snapshot_no,authority,kind,template_id,document_number,revision,linked_doc,payload,created_at";
async function context(minimum="view"){
 const entry=await pilotContext("evidence",minimum);
 const {org,user,profile}=entry;
 const ctx=await companyDocumentContext();
 if(ctx.organization.id!==org.id||ctx.user.id!==user.id||profile.level==="owner"&&!isExpositionOwnerContext(org,user,ctx))throw Error("Organisation mismatch");
 const canRecord=aviationNativeWriteAllowed(profile,"evidence","approve")&&ctx.canAuthor&&await appointmentAllowed(entry,["aviation_accountable_manager","aviation_exposition_manager"]);
 if(minimum==="approve"&&!canRecord)throw Error("Authorised exposition evidence approval required");
 return {org,user,client:ctx.client,admin:createAdminClient(),canRecord,delegated:profile.level!=="owner"};
}
const kind=d=>/\b(MOE|maintenance organisation exposition|maintenance organization exposition)\b/i.test(d.document_number+" "+d.title)?"MOE":/\b(POE|production organisation exposition|production organization exposition)\b/i.test(d.document_number+" "+d.title)?"POE":"";
const fields="id,series_id,document_number,title,revision,status,review_date,distribution,file_sha256,standard,previous_document_id";
export async function getExpositions(){
 const {org,client,admin,canRecord,delegated}=await context();
 const documents=await companyDocumentRows(client,"company_documents",fields,q=>q.eq("organization_id",org.id),["created_at","id"]);
 const docs=documents.filter(kind).reverse();
 const series=new Set(docs.map(d=>d.series_id));
 const visible=documents.filter(d=>series.has(d.series_id)&&d.series_id||kind(d)).reverse();
 const history=await companyDocumentRows(admin,"aviation_exposition_reviews","seq,doc,series,authority,evidence,checked_at,digest,ready,revision",q=>q.eq("org",org.id),["seq"]);
 const snapshotsRaw=await companyDocumentRows(admin,"aviation_exposition_draft_snapshots",SNAP,q=>q.eq("org",org.id),["draft_id","snapshot_no"]);
 const visibleIds=new Set(visible.map(d=>d.id));
 const allSnapshots=delegated?snapshotsRaw.filter(s=>s.linked_doc&&visibleIds.has(s.linked_doc)):snapshotsRaw;
 const snapshots=latestAuthoringSnapshots(allSnapshots);
 const today=new Date().toISOString().slice(0,10);
 const records=[];
 for(let i=0;i<visible.length;i+=60){
 const batch=visible.slice(i,i+60),ids=batch.map(d=>d.id);
 const [rec,rev]=await Promise.all([companyDocumentRows(client,"company_document_recipients","document_id,person_id,acknowledged_at",q=>q.in("document_id",ids),["document_id","person_id"]),companyDocumentRows(client,"company_document_reviews","id,document_id,person_id,role,decision,decided_by,decided_at,accepted_at",q=>q.in("document_id",ids),["document_id","person_id","role"])]);
 for(const d of batch){
 const recipients=rec.filter(x=>x.document_id===d.id);
 const checks=history.filter(x=>x.doc===d.id).reverse().map(({digest,...x})=>({...x,match:!!digest&&digest===d.file_sha256&&x.revision===d.revision}));
 const seriesDocuments=new Set(documents.filter(x=>x.series_id===d.series_id&&d.series_id).map(x=>x.id));
 const authored=allSnapshots.filter(s=>s.document_number===d.document_number||s.linked_doc===d.id||seriesDocuments.has(s.linked_doc));
 const authorities=[...new Set([...history.filter(x=>x.series===d.series_id&&d.series_id).map(x=>x.authority),...authored.flatMap(s=>[s.authority,...(s.payload.requiredAuthorities||[])])])].sort();
 const authoring=authorities.map(a=>linkedSnapshot(snapshots,d,a)).filter(Boolean).map(s=>({authority:s.authority,draftId:s.draft_id,snapshotNo:s.snapshot_no,progress:validationProgress(templateFor(s.authority,s.kind),s.payload.chapters),identityValidated:coverValidated(s.payload.cover),currentTemplate:s.template_id===templateFor(s.authority,s.kind)?.templateId,scope:s.payload.requiredAuthorities||[s.authority]}));
 const manualKind=kind(d)||kind(docs.find(x=>x.series_id===d.series_id)),reviews=rev.filter(x=>x.document_id===d.id);
 const workflow=expositionWorkflow({...d,kind:manualKind},authorities,snapshots,checks,reviews,today,authored.length>0);
 records.push({...d,authoring,authored:authored.length>0,kind:manualKind,checks,authorities,workflow,total:recipients.length,ack:recipients.filter(x=>x.acknowledged_at).length,decisions:reviews.map(x=>[x.role,x.decision||"pending"].join(" · "))});
 }}
 return {name:org.name,records,today,canRecord};
}
export async function recordExposition(id,authority,digest,input){
 const {org,user,client,admin}=await context("approve");
 const {data:d,error}=await client.from("company_documents").select(fields).eq("organization_id",org.id).eq("id",id).single();
 if(error||!d||!kind(d)||!d.series_id||d.file_sha256!==digest||!["EASA","UK CAA"].includes(authority)||!["current","draft","in_review","approved"].includes(d.status))throw Error("Refresh the document");
 if(!d.file_sha256)return {ok:false,error:"Attach the controlled manual file in the DMS before recording its matrix."};
 const evidence=Object.fromEntries(["am","counter","scope","schedule","mapping","impact","decision","route","effective","confirmed"].map(k=>[k,String(input[k]||"").trim().slice(0,600)]));
 if(evidence.effective&&!/^\d{4}-\d{2}-\d{2}$/.test(evidence.effective))return {ok:false,error:"Invalid effective date"};
 const baseline=baselineFor(authority,kind(d));
 try{
 evidence.matrix=readMatrix(input,baseline);
 for(const k of ["submissionRef","signatureOn","submittedOn","dispositionOn","independentReviewRef"])evidence[k]=String(input[k]||"").trim().slice(0,600);
 if(input.releaseConfirmed==="yes"){
  const [snapshots,reviews]=await Promise.all([
   companyDocumentRows(admin,"aviation_exposition_draft_snapshots",SNAP,q=>q.eq("org",org.id),["draft_id","snapshot_no"]),
   companyDocumentRows(client,"company_document_reviews","id,role,decision,accepted_at,decided_at,decided_by",q=>q.eq("document_id",d.id),["id"])
  ]);
  evidence.releaseGate=releaseEvidence(input,evidence,d,baseline,linkedSnapshot(snapshots,d,authority),reviews,new Date().toISOString().slice(0,10));
 }
 }catch(err){return {ok:false,error:err.message}}
 const result=await admin.from("aviation_exposition_reviews").insert({org:org.id,series:d.series_id,doc:d.id,revision:d.revision,digest:d.file_sha256,authority,author_id:user.id,evidence});
 if(result.error)throw Error("Unable to record check");
 return true;
}

