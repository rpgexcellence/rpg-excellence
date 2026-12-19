"use server";
import {pilotContext} from "./access";
import {baselineFor,readMatrix} from "./exposition-matrix.mjs";
import {companyDocumentContext,companyDocumentRows} from "../../../../lib/company-documents";
import {createAdminClient} from "../../../../lib/supabase/admin";

async function context(){
 const {org,user}=await pilotContext("evidence");
 const ctx=await companyDocumentContext();
 if(ctx.organization.id!==org.id||ctx.user.id!==user.id||org.owner_id!==user.id)throw Error("Organisation mismatch");
 return {org,user,client:ctx.client,admin:createAdminClient()};
}
const kind=d=>/\b(MOE|maintenance organisation exposition|maintenance organization exposition)\b/i.test(d.document_number+" "+d.title)?"MOE":/\b(POE|production organisation exposition|production organization exposition)\b/i.test(d.document_number+" "+d.title)?"POE":"";
const fields="id,series_id,document_number,title,revision,status,review_date,distribution,file_sha256,standard";
export async function getExpositions(){
 const {org,client,admin}=await context();
 const documents=await companyDocumentRows(client,"company_documents",fields,q=>q.eq("organization_id",org.id),["created_at","id"]);
 const docs=documents.filter(kind).reverse();
 const series=new Set(docs.map(d=>d.series_id));
 const visible=documents.filter(d=>series.has(d.series_id)&&d.series_id||kind(d)).reverse();
 const history=await companyDocumentRows(admin,"aviation_exposition_reviews","seq,doc,series,authority,evidence,checked_at,digest,ready,revision",q=>q.eq("org",org.id),["seq"]);
 const records=[];
 for(let i=0;i<visible.length;i+=60){
 const batch=visible.slice(i,i+60),ids=batch.map(d=>d.id);
 const [rec,rev]=await Promise.all([companyDocumentRows(client,"company_document_recipients","document_id,person_id,acknowledged_at",q=>q.in("document_id",ids),["document_id","person_id"]),companyDocumentRows(client,"company_document_reviews","document_id,person_id,role,decision",q=>q.in("document_id",ids),["document_id","person_id","role"])]);
 for(const d of batch){
 const recipients=rec.filter(x=>x.document_id===d.id);
 const checks=history.filter(x=>x.doc===d.id).reverse().map(({digest,...x})=>({...x,match:!!digest&&digest===d.file_sha256&&x.revision===d.revision}));
 const authorities=[...new Set(history.filter(x=>x.series===d.series_id).map(x=>x.authority))];
 records.push({...d,kind:kind(d)||kind(docs.find(x=>x.series_id===d.series_id)),checks,authorities,total:recipients.length,ack:recipients.filter(x=>x.acknowledged_at).length,decisions:rev.filter(x=>x.document_id===d.id).map(x=>[x.role,x.decision||"pending"].join(" · "))});
 }}
 return {name:org.name,records,today:new Date().toISOString().slice(0,10)};
}
export async function recordExposition(id,authority,digest,input){
 const {org,user,client,admin}=await context();
 const {data:d,error}=await client.from("company_documents").select(fields).eq("organization_id",org.id).eq("id",id).single();
 if(error||!d||!kind(d)||!d.series_id||d.file_sha256!==digest||!["EASA","UK CAA"].includes(authority)||!["current","draft","in_review","approved"].includes(d.status))throw Error("Refresh the document");
 if(!d.file_sha256)return {ok:false,error:"Attach the controlled manual file in the DMS before recording its matrix."};
 const evidence=Object.fromEntries(["am","counter","scope","schedule","mapping","impact","decision","route","effective","confirmed"].map(k=>[k,String(input[k]||"").trim().slice(0,600)]));
 if(evidence.effective&&!/^\d{4}-\d{2}-\d{2}$/.test(evidence.effective))return {ok:false,error:"Invalid effective date"};
 try{evidence.matrix=readMatrix(input,baselineFor(authority,kind(d)))}catch(err){return {ok:false,error:err.message}}
 const result=await admin.from("aviation_exposition_reviews").insert({org:org.id,series:d.series_id,doc:d.id,revision:d.revision,digest:d.file_sha256,authority,author_id:user.id,evidence});
 if(result.error)throw Error("Unable to record check");
 return true;
}