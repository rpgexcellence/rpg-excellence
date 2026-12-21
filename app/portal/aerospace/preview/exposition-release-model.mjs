import {baselineFor,coverage} from "./exposition-matrix.mjs";
import {coverValidated} from "./exposition-cover-model.mjs";
import {templateFor,validationProgress,validUuid} from "./exposition-builder-model.mjs";

export function latestAuthoringSnapshots(rows){
 const map=new Map();
 for(const s of rows)if(!map.has(s.draft_id)||map.get(s.draft_id).snapshot_no<s.snapshot_no)map.set(s.draft_id,s);
 return [...map.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at)||a.draft_id.localeCompare(b.draft_id));
}
export function linkedSnapshot(rows,doc,authority){
 return latestAuthoringSnapshots(rows).find(s=>s.linked_doc===doc.id&&s.document_number===doc.document_number&&s.revision===doc.revision&&s.authority===authority);
}
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export function independentReviewConfirmed(reviews){
 const complete=reviews.every(r=>r.decision==="confirmed"&&r.decided_by&&r.decided_at&&r.accepted_at)&&new Set(reviews.map(r=>r.decided_by)).size===reviews.length;
 const independent=reviews.filter(r=>r.role!=="additional_approver");
 const combined=independent.length>0&&independent.every(r=>r.role==="combined");
 const separate=independent.some(r=>r.role==="verifier")&&independent.some(r=>r.role==="approver")&&independent.every(r=>["verifier","approver"].includes(r.role));
 return complete&&(combined||separate);
}
export function releaseEvidence(input,evidence,doc,baseline,snapshot,reviews,today){
 if(input.releaseConfirmed!=="yes")return null;
 if(doc.status!=="approved")throw Error("Complete the assigned independent DMS verification and approval before recording release evidence.");
 if(!snapshot||!validUuid(snapshot.draft_id)||snapshot.payload?.validationComplete!==true||snapshot.linked_doc!==doc.id||snapshot.authority!==baseline.authority||snapshot.document_number!==doc.document_number||snapshot.revision!==doc.revision)throw Error("Link and save the latest fully customer-validated authoring snapshot for this authority while the DMS record is a draft.");
 const t=templateFor(snapshot.authority,snapshot.kind);
 if(!coverValidated(snapshot.payload.cover))throw Error("Complete customer validation of the structured document identity and supporting evidence.");
 if(!t||snapshot.template_id!==t.templateId||snapshot.payload.templateId!==t.templateId||validationProgress(t,snapshot.payload.chapters).outstanding!==0)throw Error("Complete customer validation for every chapter of the current template.");
 if(!doc.file_sha256||!/^([a-f0-9]{64})$/i.test(doc.file_sha256))throw Error("A controlled file digest is required.");
 const counts=coverage(baseline,evidence.matrix?.rows);
 if(evidence.matrix?.baseline!==baseline.id||counts.gap||counts.unreviewed||!counts.total)throw Error("Complete the clause evidence matrix and resolve all gaps. N/A is permitted only with rationale.");
 if(!["scope","schedule","am","counter","mapping","impact","decision","effective"].every(k=>nonempty(evidence[k]))||evidence.confirmed!=="yes")throw Error("Complete the signature, scope, original evidence and decision checks.");
 const submissionRef=String(input.submissionRef||"").trim().slice(0,600),submittedOn=String(input.submittedOn||""),dispositionOn=String(input.dispositionOn||""),signatureOn=String(input.signatureOn||""),independentReviewRef=String(input.independentReviewRef||"").trim().slice(0,600);
 if(!submissionRef||!independentReviewRef||!date(signatureOn)||!date(submittedOn)||!date(dispositionOn)||signatureOn>submittedOn||submittedOn>dispositionOn||dispositionOn>today||!date(evidence.effective)||evidence.effective<dispositionOn)throw Error("Record submission and disposition references, independent review evidence and chronological dates (signature ≤ submission ≤ disposition ≤ today; effective date ≥ disposition).");
 if(!["Authority approval recorded","Approved procedure applied"].includes(evidence.route)||!doc.previous_document_id&&evidence.route!=="Authority approval recorded")throw Error("Initial issues require documented competent authority approval. Only eligible amendments may use the approved procedure route.");
 if(!independentReviewConfirmed(reviews)||reviews.some(r=>!date(String(r.decided_at).slice(0,10))||String(r.decided_at).slice(0,10)>signatureOn))throw Error("All required independent and additional DMS decisions must be confirmed by distinct authenticated users.");
 if(input.approvedFileConfirmed!=="yes")throw Error("Confirm the attached DMS PDF is the exact authority-approved or correctly notified operational revision, not the RPG working-draft PDF.");
 if(input.customerResponsibility!=="yes")throw Error("Confirm customer responsibility for applicability, detailed regulatory coverage, validation and evidence.");
 return {version:1,draftId:snapshot.draft_id,snapshotNo:snapshot.snapshot_no,templateId:t.templateId,baseline:baseline.id,submissionRef,signatureOn,submittedOn,dispositionOn,independentReviewRef,approvedFileConfirmed:true,customerResponsibility:true,reviewDecisions:reviews.map(r=>({id:r.id,role:r.role,decidedBy:r.decided_by,decidedAt:r.decided_at})).sort((a,b)=>a.id.localeCompare(b.id)),route:evidence.route};
}


// Read-only presentation of the evidence trail. It must never substitute for
// the database release trigger or imply that RPG independently approved a manual.
export const RELEASE_STAGES=[
 {label:"Customer validation",owner:"Customer / process owners"},
 {label:"Independent review",owner:"Independent competent reviewer(s)"},
 {label:"AM endorsement",owner:"Accountable Manager"},
 {label:"Regulatory submission",owner:"Customer submits"},
 {label:"Authority disposition",owner:"Competent authority"},
 {label:"Controlled release",owner:"Document Control"}
];
const step=(status,detail)=>({status,detail});
const byAuthority=(doc,a,snapshots,checks,reviews,today,authored)=>{
 const s=linkedSnapshot(snapshots,doc,a), t=s&&templateFor(s.authority,s.kind);
 const p=t&&validationProgress(t,s.payload?.chapters);
 const validated=!!(p?.total&&p.outstanding===0&&s.payload?.validationComplete===true&&coverValidated(s.payload.cover)&&s.template_id===t.templateId&&s.payload.templateId===t.templateId);
 const check=checks.find(x=>x.authority===a), e=check?.match===true?check.evidence||{}:{}, g=e.releaseGate;
 const original=e.confirmed==="yes";
 const signed=original&&nonempty(e.am)&&nonempty(e.counter)&&date(e.signatureOn)&&e.signatureOn<=today;
 const submitted=original&&signed&&nonempty(e.submissionRef)&&date(e.submittedOn)&&e.signatureOn<=e.submittedOn&&e.submittedOn<=today;
 const internal=["approved","current"].includes(doc.status)&&independentReviewConfirmed(reviews);
 const independent=internal&&original&&nonempty(e.independentReviewRef);
 const baseline=baselineFor(a,doc.kind), counts=baseline&&coverage(baseline,e.matrix?.rows);
 const matrixComplete=!!(counts?.total&&!counts.gap&&!counts.unreviewed&&e.matrix?.baseline===baseline.id);
 const routeOk=e.route==="Authority approval recorded"||!!doc.previous_document_id&&e.route==="Approved procedure applied";
 const disposition=original&&submitted&&nonempty(e.decision)&&date(e.dispositionOn)&&e.submittedOn<=e.dispositionOn&&e.dispositionOn<=today&&routeOk;
 let gateMatches=false;
 if(authored&&validated&&check?.ready&&g?.version===1&&g.draftId===s.draft_id&&g.snapshotNo===s.snapshot_no&&g.templateId===s.template_id&&g.baseline===baseline?.id&&g.route===e.route&&g.submissionRef===e.submissionRef&&g.independentReviewRef===e.independentReviewRef&&g.signatureOn===e.signatureOn&&g.submittedOn===e.submittedOn&&g.dispositionOn===e.dispositionOn&&g.approvedFileConfirmed===true&&g.customerResponsibility===true&&matrixComplete){
  try{
   const expected=releaseEvidence({...g,releaseConfirmed:"yes",approvedFileConfirmed:"yes",customerResponsibility:"yes"},e,{...doc,status:doc.status==="current"?"approved":doc.status},baseline,s,reviews,today);
   gateMatches=Array.isArray(g.reviewDecisions)&&g.reviewDecisions.length===expected.reviewDecisions.length&&expected.reviewDecisions.every(r=>g.reviewDecisions.some(x=>x.id===r.id&&x.role===r.role&&x.decidedBy===r.decidedBy&&Date.parse(x.decidedAt)===Date.parse(r.decidedAt)));
  }catch{/* Incomplete or stale evidence is never recorded as complete. */}
 }
 const releaseReady=gateMatches&&date(e.effective)&&e.effective<=today;
 const status=doc.status;
 return {authority:a,releaseReady,stages:[
  validated?step("recorded",p.validated+"/"+p.total+" chapters and identity validated"):s&&p?.total?step("pending",p.validated+"/"+p.total+" chapters; "+(!coverValidated(s.payload?.cover)?"identity outstanding":s.template_id!==t.templateId?"template upgrade required":"validation outstanding")):step(authored?"pending":"not-tracked",authored?"Link the current revision":"No Studio draft linked"),
  independent?step("recorded","Independent review recorded"):step("pending",internal?"Add pre-audit evidence":"DMS verification and approval outstanding"),
  signed?step("recorded","Signed "+e.signatureOn):step("pending","Signed statement / date outstanding"),
  submitted?step("recorded","Submitted "+e.submittedOn):step("pending","Submission evidence outstanding"),
  disposition&&(!authored||gateMatches)?step("recorded",e.route==="Authority approval recorded"?"Approval evidence recorded":"Authorised amendment evidence recorded"):step("pending",disposition?"Reconfirm current release evidence":"Authority decision outstanding"),
  ["withdrawn","superseded"].includes(status)?step("not-tracked",status==="withdrawn"?"Withdrawn":"Superseded"):status==="current"?(authored&&releaseReady?step("recorded","Current in DMS"):step("review","Current in DMS · verify evidence")):releaseReady?step("review","Evidence recorded · DMS release pending"):step("pending",authored?"Release held · evidence outstanding":"Release not recorded")
 ]};
};
export function expositionWorkflow(doc,authorities,snapshots,checks,reviews,today,authored){
 if(!authorities.length)return [{authority:"Unassigned",releaseReady:false,stages:[
  step("pending","Assign approval scope"),step("pending","DMS review outstanding"),step("pending","Signed statement outstanding"),step("pending","Submission evidence outstanding"),step("pending","Assign applicable authority"),step(doc.status==="current"?"review":"pending",doc.status==="current"?"Current in DMS · verify evidence":"No controlled release recorded")
 ]}];
 return authorities.map(a=>byAuthority(doc,a,snapshots,checks,reviews,today,authored));
}

