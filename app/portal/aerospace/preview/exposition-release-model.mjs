import {coverage} from "./exposition-matrix.mjs";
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
export function releaseEvidence(input,evidence,doc,baseline,snapshot,reviews,today){
 if(input.releaseConfirmed!=="yes")return null;
 if(doc.status!=="approved")throw Error("Complete the assigned independent DMS verification and approval before recording release evidence.");
 if(!snapshot||!validUuid(snapshot.draft_id)||snapshot.payload?.validationComplete!==true||snapshot.linked_doc!==doc.id||snapshot.authority!==baseline.authority||snapshot.document_number!==doc.document_number||snapshot.revision!==doc.revision)throw Error("Link and save the latest fully customer-validated authoring snapshot for this authority while the DMS record is a draft.");
 const t=templateFor(snapshot.authority,snapshot.kind);
 if(!t||snapshot.template_id!==t.templateId||snapshot.payload.templateId!==t.templateId||validationProgress(t,snapshot.payload.chapters).outstanding!==0)throw Error("Complete customer validation for every chapter of the current template.");
 if(!doc.file_sha256||!/^([a-f0-9]{64})$/i.test(doc.file_sha256))throw Error("A controlled file digest is required.");
 const counts=coverage(baseline,evidence.matrix?.rows);
 if(evidence.matrix?.baseline!==baseline.id||counts.gap||counts.unreviewed||!counts.total)throw Error("Complete the clause evidence matrix and resolve all gaps. N/A is permitted only with rationale.");
 if(!["scope","schedule","am","counter","mapping","impact","decision","effective"].every(k=>nonempty(evidence[k]))||evidence.confirmed!=="yes")throw Error("Complete the signature, scope, original evidence and decision checks.");
 const submissionRef=String(input.submissionRef||"").trim().slice(0,600),submittedOn=String(input.submittedOn||""),dispositionOn=String(input.dispositionOn||""),signatureOn=String(input.signatureOn||""),independentReviewRef=String(input.independentReviewRef||"").trim().slice(0,600);
 if(!submissionRef||!independentReviewRef||!date(signatureOn)||!date(submittedOn)||!date(dispositionOn)||signatureOn>submittedOn||submittedOn>dispositionOn||dispositionOn>today||!date(evidence.effective)||evidence.effective<dispositionOn)throw Error("Record submission and disposition references, independent review evidence and chronological dates (signature ≤ submission ≤ disposition ≤ today; effective date ≥ disposition).");
 if(!["Authority approval recorded","Approved procedure applied"].includes(evidence.route)||!doc.previous_document_id&&evidence.route!=="Authority approval recorded")throw Error("Initial issues require documented competent authority approval. Only eligible amendments may use the approved procedure route.");
 if(!reviews.some(r=>r.role==="verifier")||!reviews.some(r=>r.role==="approver")||reviews.some(r=>r.decision!=="confirmed"||!r.decided_by||!r.decided_at||!r.accepted_at)||new Set(reviews.map(r=>r.decided_by)).size!==reviews.length||reviews.some(r=>!date(String(r.decided_at).slice(0,10))||String(r.decided_at).slice(0,10)>signatureOn))throw Error("Independent DMS decisions must be confirmed by distinct authenticated reviewers.");
 if(input.approvedFileConfirmed!=="yes")throw Error("Confirm the attached DMS PDF is the exact authority-approved or correctly notified operational revision, not the RPG working-draft PDF.");
 if(input.customerResponsibility!=="yes")throw Error("Confirm customer responsibility for applicability, detailed regulatory coverage, validation and evidence.");
 return {version:1,draftId:snapshot.draft_id,snapshotNo:snapshot.snapshot_no,templateId:t.templateId,baseline:baseline.id,submissionRef,signatureOn,submittedOn,dispositionOn,independentReviewRef,approvedFileConfirmed:true,customerResponsibility:true,reviewDecisions:reviews.map(r=>({id:r.id,role:r.role,decidedBy:r.decided_by,decidedAt:r.decided_at})).sort((a,b)=>a.id.localeCompare(b.id)),route:evidence.route};
}
