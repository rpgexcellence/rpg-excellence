import test from "node:test";
import assert from "node:assert/strict";
import {templateFor,readDraft,validationProgress} from "../app/portal/aerospace/preview/exposition-builder-model.mjs";
import {baselineFor} from "../app/portal/aerospace/preview/exposition-matrix.mjs";
import {linkedSnapshot,releaseEvidence,expositionWorkflow} from "../app/portal/aerospace/preview/exposition-release-model.mjs";
const id="a0000000-0000-4000-8000-000000000001";
const doc={id,document_number:"UAT-MOE",revision:"0",status:"approved",file_sha256:"a".repeat(64),previous_document_id:null};
const baseline=baselineFor("UK CAA","MOE"),t=templateFor("UK CAA","MOE");
const cover={legalName:"Fictional UAT organisation",principalAddress:"Fictional location",telephone:"UAT",fax:"N/A",email:"uat@example.invalid",approvalRef:"UAT ONLY",approvalState:"certificate",copyNumber:"UAT",evidence:"Synthetic test fixture",issueDate:"2026-12-01",revisionDate:"2026-12-19",validated:true};
const draft=(chapters={},requiredAuthorities=["UK CAA"])=>({authority:"UK CAA",kind:"MOE",templateId:t.templateId,title:"UAT only",number:doc.document_number,issue:"1",revision:doc.revision,linkedDoc:id,change:"test",chapters,requiredAuthorities,cover});
const chapters=Object.fromEntries(t.chapters.map(c=>[c.id,{body:"Fictitious UAT procedure",references:"UAT evidence reference",customerValidated:true}]));
const snapshot={draft_id:"a0000000-0000-4000-8000-000000000002",snapshot_no:1,authority:"UK CAA",kind:"MOE",template_id:t.templateId,document_number:doc.document_number,revision:doc.revision,linked_doc:id,created_at:"2026-12-19T00:00:00Z",payload:readDraft(draft(chapters))};
const matrix={baseline:baseline.id,rows:Object.fromEntries(baseline.rows.map(r=>[r.id,{status:"mapped",section:r.section,evidence:"UAT"}]))};
const evidence={scope:"UAT",schedule:"UAT",am:"UAT",counter:"UAT",mapping:"UAT",impact:"UAT",decision:"UAT",effective:"2026-12-19",route:"Authority approval recorded",confirmed:"yes",matrix};
const input={releaseConfirmed:"yes",submissionRef:"UAT",independentReviewRef:"UAT",signatureOn:"2026-12-18",submittedOn:"2026-12-18",dispositionOn:"2026-12-19",approvedFileConfirmed:"yes",customerResponsibility:"yes"};
const reviews=[{id:"1",role:"verifier",decision:"confirmed",decided_by:"v",decided_at:"2026-12-18T08:00:00Z",accepted_at:"2026-12-18T07:00:00Z"},{id:"2",role:"approver",decision:"confirmed",decided_by:"a",decided_at:"2026-12-18T09:00:00Z",accepted_at:"2026-12-18T07:00:00Z"}];
const check=(i=input,e=evidence,d=doc,s=snapshot,r=reviews)=>releaseEvidence(i,e,d,baseline,s,r,"2026-12-19");
test("legacy save and incomplete draft never become customer validated",()=>{
 const p=readDraft(draft({"1.1":{body:"Draft",references:"R"}}));
 assert.equal(p.validationComplete,false);assert.equal(validationProgress(t,p.chapters).validated,0);
 assert.throws(()=>readDraft(draft({"1.1":{body:"Draft",customerValidated:true}})),/objective evidence/);
 assert.throws(()=>readDraft(draft({"L2.1":{proposedNA:true,rationale:"Scope",customerValidated:true}})),/objective evidence/);
 const n=readDraft(draft({"L2.1":{proposedNA:true,rationale:"Scope",references:"Scope certificate",customerValidated:true}}));
 assert.equal(validationProgress(t,n.chapters).validated,1);
 assert.equal(snapshot.payload.validationComplete,true);
});
test("approval scope is explicit, dual preserved, unknown and empty rejected",()=>{
 assert.deepEqual(readDraft(draft({},["UK CAA","EASA"])).requiredAuthorities,["UK CAA","EASA"]);
 assert.throws(()=>readDraft(draft({},["EASA"])),/applicable authority/);
 assert.throws(()=>readDraft(draft({},["UK CAA","other"])),/applicable authority/);
});
test("release only records actual attested file-specific evidence, never auto approves",()=>{
 const g=check();assert.equal(g.snapshotNo,1);assert.equal(g.approvedFileConfirmed,true);assert.equal(g.reviewDecisions.length,2);
 assert.equal(check({...input,releaseConfirmed:""}),null);
 assert.throws(()=>check({...input,approvedFileConfirmed:""}),/exact authority-approved/);
 assert.throws(()=>check({...input,customerResponsibility:""}),/customer responsibility/);
 assert.throws(()=>check({...input,submissionRef:""}),/submission/);
 assert.throws(()=>check({...input,submittedOn:"2026-12-20"}),/chronological/);
 assert.throws(()=>check(input,{...evidence,route:"Approved procedure applied"}),/Initial issues/);
 assert.ok(check(input,{...evidence,route:"Approved procedure applied"},{...doc,previous_document_id:id}));
});
test("gaps, stale draft, incomplete validation and non-independent review prevent release recording",()=>{
 assert.throws(()=>check(input,{...evidence,matrix:{...matrix,rows:{}}}),/matrix/);
 assert.throws(()=>check(input,evidence,{...doc,status:"draft"}),/independent DMS/);
 assert.throws(()=>check(input,evidence,doc,{...snapshot,payload:readDraft(draft())}),/fully customer-validated/);
 assert.throws(()=>check(input,evidence,doc,{...snapshot,revision:"1"}),/fully customer-validated/);
 assert.throws(()=>check(input,evidence,doc,snapshot,[reviews[0],{...reviews[1],decided_by:"v"}]),/distinct authenticated/);
 assert.throws(()=>check(input,evidence,doc,snapshot,[reviews[0],{...reviews[1],decision:"changes_required"}]),/confirmed/);
});
test("later unlinked snapshot invalidates the earlier attached snapshot",()=>{
 assert.equal(linkedSnapshot([snapshot],doc,"UK CAA"),snapshot);
 assert.equal(linkedSnapshot([snapshot,{...snapshot,snapshot_no:2,linked_doc:null}],doc,"UK CAA"),undefined);
 assert.equal(linkedSnapshot([snapshot,{...snapshot,snapshot_no:2}],doc,"UK CAA").snapshot_no,2);
 assert.equal(linkedSnapshot([snapshot],doc,"EASA"),undefined);
});

const workflowDoc={...doc,kind:"MOE"};
const wfCheck={authority:"UK CAA",match:true,ready:true,evidence:{...evidence,...Object.fromEntries(["submissionRef","independentReviewRef","signatureOn","submittedOn","dispositionOn"].map(k=>[k,input[k]])),releaseGate:check()}};
const workflow=(d=workflowDoc,scope=["UK CAA"],ss=[snapshot],cc=[wfCheck],rr=reviews,authored=true)=>expositionWorkflow(d,scope,ss,cc,rr,"2026-12-19",authored);
test("release progress displays an unassigned or unlinked draft without inventing evidence",()=>{
 const a=workflow(workflowDoc,[],[],[],[],false)[0];
 assert.equal(a.authority,"Unassigned");
 assert.ok(a.stages.every(x=>x.status==="pending"));
 const b=workflow({...workflowDoc,status:"draft"},["UK CAA"],[],[],[],false)[0];
 assert.equal(b.stages[0].status,"not-tracked");
 assert.equal(b.stages[5].status,"pending");
});
test("approved DMS status and recorded regulator disposition do not equal controlled release",()=>{
 const a=workflow()[0];
 assert.equal(a.releaseReady,true);
 assert.deepEqual(a.stages.map(s=>s.status),["recorded","recorded","recorded","recorded","recorded","review"]);
 assert.equal(workflow({...workflowDoc,status:"current"})[0].stages[5].status,"recorded");
});
test("dual-scope workflow keeps authorities separate; missing EASA is never marked recorded",()=>{
 const a=workflow(workflowDoc,["UK CAA","EASA"]);
 assert.equal(a.length,2);
 assert.equal(a[0].releaseReady,true);
 assert.equal(a[1].releaseReady,false);
 assert.ok(a[1].stages.every(s=>s.status==="pending"));
});
test("stale file, snapshot or DMS decision must not show current release evidence",()=>{
 const staleFile=workflow(workflowDoc,["UK CAA"],[snapshot],[{...wfCheck,match:false}])[0];
 assert.equal(staleFile.releaseReady,false);
 assert.equal(staleFile.stages[2].status,"pending");
 const staleSnapshot=workflow(workflowDoc,["UK CAA"],[snapshot,{...snapshot,snapshot_no:2}])[0];
 assert.equal(staleSnapshot.releaseReady,false);
 assert.equal(staleSnapshot.stages[4].status,"pending");
 const changedReview=workflow({...workflowDoc,status:"current"},["UK CAA"],[snapshot],[wfCheck],[reviews[0],{...reviews[1],decided_at:"2026-12-18T10:00:00Z"}])[0];
 assert.equal(changedReview.releaseReady,false);
 assert.equal(changedReview.stages[5].status,"review");
});
test("chapter validation alone cannot satisfy the current structured identity release gate",()=>{
 const p=readDraft({...draft(chapters),cover:{...cover,validated:false}});
 assert.equal(p.validationComplete,false);
 assert.throws(()=>check(input,evidence,doc,{...snapshot,payload:{...p,validationComplete:true}}),/structured document identity/);
});


test("one combined reviewer is sufficient, with full exact-file and authority gates unchanged",()=>{
 const combined=[{...reviews[0],role:"combined"}];
 const result=check(input,evidence,doc,snapshot,combined);
 assert.equal(result.reviewDecisions.length,1);
 assert.equal(result.reviewDecisions[0].role,"combined");
 assert.throws(()=>check(input,evidence,doc,snapshot,[...combined,reviews[1]]),/confirmed/);
 assert.throws(()=>check(input,evidence,doc,snapshot,[{...combined[0],accepted_at:null}]),/confirmed/);
 assert.throws(()=>check({...input,approvedFileConfirmed:""},evidence,doc,snapshot,combined),/exact authority-approved/);
 const a=workflow(workflowDoc,["UK CAA","EASA"],[snapshot],[{...wfCheck,evidence:{...wfCheck.evidence,releaseGate:result}}],combined);
 assert.equal(a[0].releaseReady,true);assert.equal(a[1].releaseReady,false);
});

test("multiple independent reviewers and supplementary author approval preserve all authority gates",()=>{
 const combined=reviews.map(r=>({...r,role:"combined"}));
 const extra={...reviews[1],id:"3",role:"additional_approver",decided_by:"author"};
 assert.equal(check(input,evidence,doc,snapshot,[...combined,extra]).reviewDecisions.length,3);
 assert.throws(()=>check(input,evidence,doc,snapshot,[extra]),/confirmed/);
 assert.throws(()=>check(input,evidence,doc,snapshot,[...combined,{...extra,decision:null}]),/confirmed/);
 assert.throws(()=>check(input,evidence,doc,snapshot,[...combined,{...extra,decided_by:"v"}]),/distinct authenticated/);
 assert.throws(()=>check({...input,approvedFileConfirmed:""},evidence,doc,snapshot,[...combined,extra]),/exact authority-approved/);
});
