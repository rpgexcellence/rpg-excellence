import test from "node:test";
import assert from "node:assert/strict";
import {exampleSnapshot,asOf,testPeople} from "../app/portal/aerospace/preview/examples.mjs";
import {bucket} from "../app/portal/aerospace/preview/evidence.mjs";
import {classify,due} from "../lib/aviation-roles.mjs";
test("pilot examples cover all workspaces and deadline boundaries",()=>{
 const rows=i=>exampleSnapshot(i).results.flatMap(r=>r.rows);
 for(let i=0;i<12;i++)assert.ok(rows(i).length,"workspace "+i);
 const totals={};
 for(const r of rows(-1)){const k=bucket(r.due,asOf); totals[k]=(totals[k]||0)+1}
 assert.deepEqual(totals,{Overdue:2,Today:1,"Next 30 days":2,Later:2,Undated:2});
 assert.equal(rows(5).find(r=>r.status==="closed").due,null);
 const a=testPeople.authorizations[0];
 assert.equal(classify(a,testPeople.people[0],asOf),"current");
 assert.ok(due(a,asOf));
});
test("supplier drilldown has two fictitious suppliers with distinct deadlines",()=>{
 const rows=exampleSnapshot(9).results.flatMap(r=>r.rows);
 assert.deepEqual(rows.map(r=>[r.status,bucket(r.due,asOf)]),[["verified","Next 30 days"],["expired","Overdue"]]);
 assert.ok(rows.every(r=>r.title.startsWith("Demo ")));
});
