import test from "node:test";
import assert from "node:assert/strict";
import {BASELINES,baselineFor,coverage,getMatrix,readMatrix,matrixCsv,isExpositionOwnerContext} from "../app/portal/aerospace/preview/exposition-matrix.mjs";
const base=baselineFor("UK CAA","MOE");
const empty=b=>({matrixBaseline:b.id});
const payload=(b,fields)=>({...empty(b),...fields});
test("four unique regulator-specific baselines include all primary exposition subparagraphs",()=>{
 assert.equal(Object.keys(BASELINES).length,4);
 assert.equal(new Set(Object.values(BASELINES).map(x=>x.id)).size,4);
 for(const b of Object.values(BASELINES)){
  assert.equal(new Set(b.rows.map(r=>r.id)).size,b.rows.length);
  for(let i=1;i<=(b.kind==="MOE"?17:13);i++)assert.ok(b.rows.some(r=>r.id==="a"+i));
  assert.ok(b.rows.some(r=>r.id==="b"));assert.ok(b.rows.some(r=>r.id==="c"));
  assert.equal(b.rows.some(r=>r.id==="part-is"),b.authority==="EASA");
 }
 assert.equal(baselineFor("Unassigned","MOE"),null);
});
test("an empty matrix starts entirely unassessed and does not claim readiness",()=>{
 const r=readMatrix(empty(base),base);
 assert.equal(coverage(base,r.rows).unreviewed,base.rows.length);
 assert.equal(coverage(base,r.rows).mapped,0);
});
test("mapped items require section and implementation evidence",()=>{
 const p={"matrix:a1:status":"mapped","matrix:a1:section":"1.1"};
 assert.throws(()=>readMatrix(payload(base,p),base),/evidence reference/);
 p["matrix:a1:evidence"]="DMS-123 signed record";
 const c=coverage(base,readMatrix(payload(base,p),base).rows);
 assert.equal(c.mapped,1);assert.equal(c.unreviewed,base.rows.length-1);
});
test("not applicable needs conditional row and rationale; gap needs action",()=>{
 assert.throws(()=>readMatrix(payload(base,{"matrix:a1:status":"not_applicable","matrix:a1:rationale":"No"}),base),/eligible/);
 assert.throws(()=>readMatrix(payload(base,{"matrix:a14:status":"not_applicable"}),base),/rationale/);
 assert.throws(()=>readMatrix(payload(base,{"matrix:a14:status":"gap"}),base),/required action/);
 const r=readMatrix(payload(base,{"matrix:a14:status":"not_applicable","matrix:a14:rationale":"No subcontracting; verified scope","matrix:a14:evidence":"UAT approval schedule"}),base);
 assert.equal(coverage(base,r.rows).not_applicable,1);
});
test("authorities, kind, file digest and source revisions cannot reuse assessments",()=>{
 const other=baselineFor("EASA","MOE"),poe=baselineFor("UK CAA","POE");
 const matrix=readMatrix(empty(base),base);
 assert.throws(()=>readMatrix(empty(base),other),/baseline changed/);
 const check={match:true,authority:"UK CAA",evidence:{matrix}};
 assert.equal(Object.keys(getMatrix(base,check)).length,base.rows.length);
 for(const b of [other,poe])assert.deepEqual(getMatrix(b,check),{});
 assert.deepEqual(getMatrix(base,{...check,match:false}),{});
 assert.deepEqual(getMatrix(base,{...check,authority:"EASA"}),{});
 assert.deepEqual(getMatrix(base,{...check,evidence:{matrix:{...matrix,baseline:"obsolete"}}}),{});
});
test("unknown statuses are rejected, unknown injected rows are not retained",()=>{
 assert.throws(()=>readMatrix(payload(base,{"matrix:a1:status":"approved"}),base),/Invalid assessment/);
 const result=readMatrix(payload(base,{"matrix:fake:status":"mapped"}),base);
 assert.equal(result.rows.fake,undefined);
});
test("malformed stored evidence cannot inflate counts",()=>{
 const counts=coverage(base,{a1:{status:"mapped",section:3,evidence:"reference"},a2:{status:"not_applicable",rationale:"no"},a3:{status:"gap"},a14:{status:"not_applicable",rationale:"Scope review",evidence:"UAT certificate"}});
 assert.equal(counts.mapped,0);assert.equal(counts.not_applicable,1);assert.equal(counts.gap,0);
 assert.equal(counts.unreviewed,base.rows.length-1);
});

test("CSV includes every baseline row, identifies revision and neutralises spreadsheet formulas",()=>{
 const matrix=readMatrix(payload(base,{"matrix:a1:status":"mapped","matrix:a1:section":"1.1","matrix:a1:evidence":"=HYPERLINK(\"bad\")"}),base);
 const csv=matrixCsv(base,{document_number:"MOE-1",revision:"2"},{match:true,authority:"UK CAA",checked_at:"2026-12-19T20:00:00Z",evidence:{matrix}});
 assert.equal(csv.split("\r\n").length,base.rows.length+1);
 assert.ok(csv.includes('"MOE-1","2","UK CAA"'));
 assert.ok(csv.includes("'=HYPERLINK"));
 const stale=matrixCsv(base,{document_number:"MOE-1",revision:"3"},{match:false,authority:"UK CAA",evidence:{matrix}});
 assert.ok(!stale.includes("HYPERLINK"));assert.ok(stale.includes("Not assessed"));
});

test("exposition uses the verified DMS owner while retaining tenant and actor isolation",()=>{
 const org={id:"org-1",name:"Pilot"},user={id:"owner-1"},ctx={organization:{id:"org-1",owner_id:"owner-1"},user:{id:"owner-1"}};
 assert.equal(isExpositionOwnerContext(org,user,ctx),true);
 assert.equal(isExpositionOwnerContext(org,user,{...ctx,organization:{id:"org-2",owner_id:"owner-1"}}),false);
 assert.equal(isExpositionOwnerContext(org,user,{...ctx,organization:{id:"org-1",owner_id:"other"}}),false);
 assert.equal(isExpositionOwnerContext(org,user,{...ctx,user:{id:"other"}}),false);
 assert.equal(isExpositionOwnerContext(null,user,ctx),false);
});
test("both POE profiles distinguish all six flight-test clauses and parent scope",()=>{
 for(const a of ["UK CAA","EASA"]){
  const b=baselineFor(a,"POE"),ft=b.rows.filter(r=>/^ft[1-6]$/.test(r.id));
  assert.equal(ft.length,6);
  assert.deepEqual(ft.map(r=>r.clause),["i","ii","iii","iv","v","vi"].map(x=>"21.A.143(a)(13)("+x+")"));
  const counts=coverage(b,{a13:{status:"mapped",section:"1.13",evidence:"UAT"},ft1:{status:"not_applicable",evidence:"UAT",rationale:"Contradictory scope"}});
  assert.equal(counts.not_applicable,0);
 }
});
test("all profiles require source-specific evidence; conditional N/A needs evidence and rationale",()=>{
 for(const b of Object.values(BASELINES)){
  assert.equal(b.rows.find(r=>r.id==="scope-review").conditional,false);
  assert.equal(b.rows.find(r=>r.id==="support-docs").conditional,false);
  if(b.kind==="MOE")assert.equal(b.rows.filter(r=>r.id.startsWith("cm-")).length,3);
  if(b.authority==="EASA")assert.equal(b.rows.filter(r=>r.id.startsWith("is-")).length,13);
 }
 assert.throws(()=>readMatrix(payload(base,{"matrix:a14:status":"not_applicable","matrix:a14:rationale":"Scope only"}),base),/objective evidence/);
});
