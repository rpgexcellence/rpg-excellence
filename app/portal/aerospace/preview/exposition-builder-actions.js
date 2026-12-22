"use server";
import {randomUUID} from "node:crypto";
import {pilotContext,appointmentAllowed} from "./access";
import {aviationNativeWriteAllowed} from "../../../../lib/aviation-commercial-access.mjs";
import {companyDocumentContext,companyDocumentRows} from "../../../../lib/company-documents";
import {createAdminClient} from "../../../../lib/supabase/admin";
import {isExpositionOwnerContext} from "./exposition-matrix.mjs";
import {readDraft,validUuid,nextSnapshotVersion,documentKind,canLinkDraftDocument,canUpgradeTemplate} from "./exposition-builder-model.mjs";

const TABLE="aviation_exposition_draft_snapshots",META="draft_id,snapshot_no,authority,kind,template_id,title,document_number,revision,linked_doc,change_summary,created_at",SNAP=META+",payload";
async function context(minimum="view"){
 const entry=await pilotContext("evidence",minimum);
 const {org,user,profile}=entry,ctx=await companyDocumentContext();
 if(ctx.organization.id!==org.id||ctx.user.id!==user.id||profile.level==="owner"&&!isExpositionOwnerContext(org,user,ctx))throw Error("Organisation mismatch");
 const canAuthor=aviationNativeWriteAllowed(profile,"evidence","contribute")&&ctx.canAuthor&&await appointmentAllowed(entry,["aviation_exposition_manager","aviation_accountable_manager"]);
 if(minimum==="contribute"&&!canAuthor)throw Error("Authorised exposition author required");
 // Never expose another person's unlinked drafts or draft history.
 const restrict=q=>profile.level==="owner"?q:q.eq("created_by",user.id);
 return {org,user,client:ctx.client,admin:createAdminClient(),canAuthor,restrict};
}
export async function getAuthoringWorkspace(){
 const {org,client,admin,canAuthor,restrict}=await context();
 const [all,documents]=await Promise.all([
  companyDocumentRows(admin,TABLE,META,q=>restrict(q.eq("org",org.id)),["created_at","draft_id","snapshot_no"]),
  companyDocumentRows(client,"company_documents","id,organization_id,document_number,title,revision,status",q=>q.eq("organization_id",org.id).eq("status","draft"),["id"])
 ]);
 const latest=new Map();
 for(const s of all)if(!latest.has(s.draft_id)||latest.get(s.draft_id).snapshot_no<s.snapshot_no)latest.set(s.draft_id,s);
 return {name:org.name,canAuthor,drafts:[...latest.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at)),documents:documents.filter(documentKind).map(d=>({id:d.id,kind:documentKind(d),document_number:d.document_number,title:d.title,revision:d.revision}))};
}
async function history(admin,org,draft,restrict){
 return (await companyDocumentRows(admin,TABLE,"snapshot_no,created_at,change_summary,revision",q=>restrict(q.eq("org",org.id).eq("draft_id",draft)),["snapshot_no"])).reverse();
}
export async function openAuthoringDraft(draftId,version=null){
 if(!validUuid(draftId)||version!==null&&(!Number.isInteger(version)||version<1))throw Error("Invalid draft identifier");
 const {org,admin,restrict}=await context();
 let q=restrict(admin.from(TABLE).select(SNAP).eq("org",org.id).eq("draft_id",draftId));
 if(version!==null)q=q.eq("snapshot_no",version);
 const {data:snapshot,error}=await q.order("snapshot_no",{ascending:false}).limit(1).maybeSingle();
 if(error||!snapshot)throw Error("Draft unavailable");
 return {snapshot,history:await history(admin,org,draftId,restrict)};
}
export async function saveAuthoringDraft(draftId,expected,payload){
 const {org,user,client,admin,restrict}=await context("contribute");
 let draft;
 try{draft=readDraft(payload)}catch(err){return {ok:false,error:err.message}}
 if(draftId!==null&&!validUuid(draftId))return {ok:false,error:"Invalid draft identifier"};
 let latest=null;
 if(draftId){
  const {data,error}=await restrict(admin.from(TABLE).select("snapshot_no,authority,kind,template_id").eq("org",org.id).eq("draft_id",draftId)).order("snapshot_no",{ascending:false}).limit(1).maybeSingle();
  if(error||!data)return {ok:false,error:"Draft unavailable. Reopen the register."};
  latest=data;
  if(latest.authority!==draft.authority||latest.kind!==draft.kind)return {ok:false,error:"Authority and manual kind are fixed for this draft."};
  if(latest.template_id!==draft.templateId){
   if(!canUpgradeTemplate(latest,draft))return {ok:false,error:"Unsupported template change."};
   if(draft.cover.validated||Object.values(draft.chapters).some(c=>c.customerValidated))return {ok:false,error:"Save the upgraded working snapshot before revalidating its identity or chapters."};
  }
 }
 let version;
 try{version=nextSnapshotVersion(latest,expected)}catch(err){return {ok:false,error:err.message}}
 if(draft.linkedDoc){
  const {data:doc,error}=await client.from("company_documents").select("id,organization_id,document_number,title,revision,status").eq("organization_id",org.id).eq("id",draft.linkedDoc).maybeSingle();
  if(error||!canLinkDraftDocument(doc,org.id,draft.kind))return {ok:false,error:"Linked DMS record is unavailable, belongs to another profile, or is no longer a draft."};
  if(doc.document_number!==draft.number||doc.revision!==draft.revision)return {ok:false,error:"Document number and revision must match the linked DMS draft. Unlink or refresh the record."};
 }
 const id=draftId||randomUUID();
 const {data:snapshot,error}=await admin.from(TABLE).insert({org:org.id,draft_id:id,snapshot_no:version,authority:draft.authority,kind:draft.kind,template_id:draft.templateId,title:draft.title,document_number:draft.number,revision:draft.revision,linked_doc:draft.linkedDoc,change_summary:draft.change,payload:draft,created_by:user.id}).select(SNAP).single();
 if(error||!snapshot)return {ok:false,error:error?.code==="23505"?"Another session saved this draft. Reopen the latest snapshot.":"Save could not be confirmed. Refresh the register before retrying."};
 return {ok:true,snapshot,history:await history(admin,org,id,restrict)};
}

