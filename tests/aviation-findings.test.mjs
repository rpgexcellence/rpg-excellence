import test from "node:test";
import assert from "node:assert/strict";
import {classification,selectAviationFindings,projectFindings,findingScope,findingAttention,findingClassification,findingValue,caseStage,findingStats,matchFinding,findingTrend,evaluatedActions} from "../app/portal/aerospace/preview/findings-model.mjs";
import {demoFindings} from "../app/portal/aerospace/preview/findings-demo.mjs";
const day="2026-12-19";
const rows=projectFindings(demoFindings);
test("only authoritatively recorded origin produces authority-issued level 1, legacy and provisional remain distinct",()=>{
 const g=classification({level:"1",framework:"UK CAA Part-145",origin:"Internal provisional"});
 assert.equal(g.origin,"Internal provisional");
 assert.equal(findingAttention({status:"response_due",regulatory:g},"level1",day),false);
 assert.equal(findingAttention({status:"response_due",regulatory:classification("Level 1")},"level1",day),false);
 assert.equal(findingClassification({regulatory:classification("Level 1")}),"Level 1 · Origin unconfirmed");
 assert.equal(findingAttention({status:"response_due",regulatory:classification({level:"1",framework:"EASA Part-145",origin:"Authority-issued"})},"level1",day),true);
});
test("finding cohort permits only scoped audit links and explicit same-company aviation classification",()=>{
 const records=[{id:1,audit_id:"a"},{id:2,organization_id:"org",source_audit_id:"a"},{id:3,organization_id:"org",aviation_grade:{framework:"EASA Part-145",level:"2",origin:"Authority-issued"}},{id:4,organization_id:"other",aviation_grade:{framework:"EASA Part-145",level:"2"}},{id:5,organization_id:"other",source_audit_id:"a"},{id:6,organization_id:"org",aviation_grade:"Level 1"}];
 assert.deepEqual(selectAviationFindings(records,new Set(["a"]),"org").map(r=>r.id),[1,2,3]);
});
test("verified closure, open deadline and withdrawal counts retain independent meaning",()=>{
 const s=findingStats(rows,day);assert.equal(s.total,8);assert.equal(s.open,6);assert.equal(s.overdue,2);assert.equal(s.level1,1);assert.equal(s.linked,4);assert.equal(s.verified,1);assert.equal(s.unverified,1);assert.equal(s.due7,2);assert.equal(s.undated,1);
 assert.equal(findingAttention({status:"withdrawn",agreed_date:"2026-12-01"},"overdue",day),false);
 assert.equal(findingAttention({status:"open",agreed_date:"2026-12-19"},"due7",day),true);
 assert.equal(findingAttention({status:"open",agreed_date:"2026-12-26"},"due7",day),true);
 assert.equal(findingAttention({status:"open",agreed_date:"2026-12-27"},"due7",day),false);
});
test("profile scope includes recorded audit standards and explicit framework; multi-select AND/OR and drill count match",()=>{
 assert.equal(findingScope(rows,{profile:"UK Part 145"}).length,2);
 assert.equal(findingScope(rows,{scope:"authority"}).length,3);
 assert.equal(findingScope(rows,{scope:"provisional"}).length,1);
 const filtered=rows.filter(r=>matchFinding(r,{choices:{source:["EASA Part-145","UK CAA Part-145"],status:["Action in progress","Response due"]}},day));
 assert.equal(filtered.length,3);
 const stats=findingStats(rows,day);for(const [value,n] of stats.stages)assert.equal(rows.filter(r=>matchFinding(r,{group:{key:"status",value}},day)).length,n);
});
test("case stage distinguishes unavailable links, CAPA workflow and recorded closed",()=>{
 assert.equal(caseStage({linked_rca_case_id:"x"}),"Linked · case unavailable");
 assert.equal(caseStage({linked_rca_case_id:"x",capa:{case_type:"capa",capa_current_stage:"correction",status:"active"}}),"CAPA · Correction");
 assert.match(caseStage({linked_rca_case_id:"x",capa:{current_discipline:6,status:"effectiveness_review"}}),/^D6/);
 assert.equal(caseStage({linked_rca_case_id:"x",capa:{current_discipline:8,status:"closed"}}),"Closed · recorded case status");
});
test("trend counts actual recorded creation and closure dates; unavailable effectiveness stays unknown",()=>{
 const trend=findingTrend(rows,day);assert.equal(trend.length,6);assert.equal(trend.reduce((n,x)=>n+x.raised,0),8);assert.equal(trend.reduce((n,x)=>n+x.closed,0),2);
 assert.equal(evaluatedActions(rows,null),null);
 assert.deepEqual(evaluatedActions(rows,demoFindings.findingActions),{total:1,effective:1});
 assert.deepEqual(evaluatedActions(rows,[{case_id:"DEMO-8D-007",verified_at:"2026-12-10",effectiveness_result:"effective",selection_status:"rejected"}]),{total:0,effective:0});
});
