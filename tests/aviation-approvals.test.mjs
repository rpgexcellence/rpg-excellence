import test from "node:test";
import assert from "node:assert/strict";
import {isApprovalCandidate,evidenceCategory,approvalScope,approvalStats,reviewBand,approvalMatches,approvalGroups,approvalValue,awaitingApproval,siteLabel,validDay} from "../app/portal/aerospace/preview/approvals-model.mjs";
import {demoApprovals} from "../app/portal/aerospace/preview/approvals-demo.mjs";
const {records,today}=demoApprovals;
test("approval evidence uses aviation scope and approval/capability terms, not unrelated documents",()=>{
 assert.equal(isApprovalCandidate({title:"Annual ISO 9001 approval certificate",standard:"ISO 9001"}),false);
 assert.equal(isApprovalCandidate({title:"EASA Part-145 capability schedule"}),true);
 assert.equal(isApprovalCandidate({title:"General register",classifications:["Aviation"],document_type:"Certificate"}),true);
 assert.equal(isApprovalCandidate({title:"Aerospace risk assessment",standard:"AS9100"}),false);
 assert.equal(evidenceCategory({title:"Aircraft capability schedule"}),"Capability evidence");
 assert.equal(evidenceCategory({title:"Equipment approval certificate"}),"Certificate evidence");
});
test("review metrics use current controlled revisions, never document due dates as regulatory expiry",()=>{
 const s=approvalStats(records,today);
 assert.deepEqual([s.total,s.series,s.current,s.overdue,s.upcoming,s.undated,s.dated,s.working,s.approved,s.awaiting,s.historical],[8,7,4,1,1,1,3,3,1,1,1]);
 assert.equal(reviewBand({status:"superseded",review_date:"2025-01-01"},today),"Not current");
 assert.equal(reviewBand({status:"draft",due_date:"2026-12-01"},today),"Not current");
 assert.equal(reviewBand({status:"current",review_date:"2026-12-19"},today),"Due today");
 assert.equal(reviewBand({status:"current",review_date:"2027-01-18"},today),"Next 30 days");
 assert.equal(reviewBand({status:"current",review_date:"2027-01-19"},today),"31–60 days");
 assert.equal(reviewBand({status:"current",review_date:"2026-02-31"},today),"No review date");
 assert.equal(validDay("2026-02-31"),false);
});
test("regulatory scope and multi-select drilldowns keep source records distinct",()=>{
 assert.equal(approvalScope(records,{profile:"UK Part 145"}).length,1);
 assert.equal(approvalScope(records,{scope:"current"}).length,4);
 assert.equal(approvalScope(records,{scope:"historical"}).length,1);
 const filtered=records.filter(d=>approvalMatches(d,{choices:{category:["Capability evidence","Certificate evidence"],status:["Current document"]},attention:"upcoming"},today));
 assert.equal(filtered.length,1);
 for(const [value,n] of approvalGroups(records,"status",today))assert.equal(records.filter(d=>approvalMatches(d,{group:{key:"status",value}},today)).length,n);
 assert.equal(approvalValue(records[0],"reference",today),records[0].id);
});
test("document workflow approval requires recorded verifier confirmation plus pending approver",()=>{
 const ver={role:"verifier",decision:"confirmed",accepted_at:"2026-12-01"};
 const app={role:"approver",decision:null};
 assert.equal(awaitingApproval({status:"in_review"},[ver,app]),true);
 assert.equal(awaitingApproval({status:"in_review"},[app]),false);
 assert.equal(awaitingApproval({status:"in_review"},[ver,{...app,decision:"approved"}]),false);
 assert.equal(awaitingApproval({status:"current"},[ver,app]),false);
 assert.equal(awaitingApproval({status:"in_review"},null),false);
 assert.equal(siteLabel({applicability:"site",sitesKnown:false}),"Document site evidence unavailable");
});
