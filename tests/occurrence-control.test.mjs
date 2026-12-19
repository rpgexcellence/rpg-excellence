import test from "node:test";
import assert from "node:assert/strict";
import {projectOccurrence,occurrenceState,scopeRows,occurrenceStats,occurrenceTimeliness,emailEvidence,occurrenceTrend,filtersMatch,isExercise,occurrenceStageSegments,occurrenceFilterValue} from "../app/portal/aerospace/preview/occurrence-model.mjs";
const now=Date.parse("2026-12-18T12:00Z");
const source={reference:"INC-1",title:"Aircraft occurrence",status:"rejected",regulatory_decision:"required",regulatory_due_at:"2026-12-18T06:00Z",triaged_at:"2026-12-17",criticality:"high"};
const row=(r={})=>{const x={...source,...r};return {...x,source:3,occurrence:projectOccurrence(x)}};
test("rejected or closed cases do not silently cancel still-recorded reporting obligations",()=>{
 for(const status of ["reported","rejected","duplicate","closed"])assert.equal(occurrenceState(row({status}),now).status,"Overdue");
});
test("reporter-supplied classification is not verified and finding grade is not severity",()=>{
 const r=row({regulatory_decision:"not_assessed",regulatory_due_at:null,triaged_at:null,reported_criticality:"high",intake_details:{reported_aviation:{authority:"EASA",finding:"Level 1",sent:"2026-12-17T00:00Z",reference:"FALSE"}}});
 assert.equal(r.occurrence.authoritySource,"Reporter supplied · unverified");assert.equal(r.occurrence.risk,"unassessed");assert.equal(r.occurrence.receipt,false);assert.equal(occurrenceState(r,now).status,"Assessment pending");
});
test("exact deadline is overdue and 24 hour boundary uses timestamps",()=>{
 assert.equal(occurrenceState(row({regulatory_due_at:"2026-12-18T12:00Z"}),now).status,"Overdue");
 assert.equal(occurrenceState(row({regulatory_due_at:"2026-12-19T12:00Z"}),now).status,"Due within 24h");
 assert.equal(occurrenceState(row({regulatory_due_at:"2026-12-19T12:01Z"}),now).status,"Notification pending");
});
test("provisional past deadline must be reviewed, not declared mandatory",()=>{
 const r=row({regulatory_decision:"not_assessed",intake_details:{aviation:{decision:"Urgent review needed",due:"2026-12-18T06:00Z"}}});assert.equal(occurrenceState(r,now).status,"Past deadline · review");
 assert.equal(occurrenceStats([r],now).required,0);
});
test("external submission requires reference and timestamp; late submission retained",()=>{
 const partial=row({regulatory_reported_at:"2026-12-17T12:00Z"});
 assert.equal(partial.occurrence.receipt,false);assert.equal(occurrenceState(partial,now).status,"Overdue");
 const sent=row({regulatory_reported_at:"2026-12-18T07:00Z",regulatory_reference:"ECCAIRS-DEMO"});
 assert.equal(occurrenceState(sent,now).status,"Submitted late");assert.equal(occurrenceTimeliness([sent],now)[0].pass,false);
 const ontime=row({regulatory_reported_at:"2026-12-18T05:00Z",regulatory_reference:"ECCAIRS-DEMO"});
 assert.equal(occurrenceTimeliness([ontime],now)[0].pass,true);
});
test("internal checkpoint submission is recorded, not a delivery confirmation",()=>{
 const x=row({regulatory_decision:"not_assessed",regulatory_due_at:null,intake_details:{aviation:{decision:"Already submitted",due:"2026-12-18T06:00Z",sent:"2026-12-17T12:00Z",reference:"REF123"}}});
 assert.equal(occurrenceState(x,now).status,"Submitted · recorded");
});
test("documented not required stops deadline; missing reason remains review",()=>{
 assert.equal(occurrenceState(row({regulatory_decision:"not_required",regulatory_reason:"Documented reason"}),now).status,"Not required");
 assert.equal(occurrenceState(row({regulatory_decision:"not_required",regulatory_reason:""}),now).status,"Past deadline · review");
});
test("explicit exercise tags excluded from operational scope and AM timeliness without guessing ambiguous titles",()=>{
 const a=row({title:"[TEST ONLY] Aircraft exercise"}),b=row({title:"Test report"}),u=row({title:"[UAT-261215] Aircraft trial"});
 assert.equal(scopeRows([a,b,u],"operations").length,1);assert.equal(scopeRows([a,b,u],"exercises").length,2);
 assert.equal(isExercise(b),false);assert.equal(occurrenceTimeliness([a,b,u],now).length,1);assert.equal(occurrenceTimeliness([a,b,u],now,true).length,3);
});
test("internal email provider acceptance is independent, no raw recipient fields exposed",()=>{
 const summary=emailEvidence([{roles:["aviation_safety_manager","person@example.org"],accepted:true,email:"person@example.org"},{roles:["site_director"],accepted:false}],[{accepted:9,failed:0}]);
 assert.equal(summary.accepted,1);assert.equal(summary.unconfirmed,1);assert.ok(!JSON.stringify(summary).includes("@"));assert.equal(summary.roles.aviation_safety_manager.accepted,1);
});
test("empty/missing records do not imply 100% reporting coverage",()=>{
 const s=occurrenceStats([],now);assert.equal(s.required,0);assert.equal(s.recorded,0);
 assert.equal(occurrenceTrend([],"2026-12-18").length,6);
});
test("authority, risk, notification and my-assignment filters use source fields",()=>{
 const r=row({regulatory_authority:"EASA"});assert.ok(filtersMatch(r,{authority:"EASA",risk:"high",status:"Overdue"},now));assert.ok(!filtersMatch(r,{authority:"UK CAA"},now));assert.ok(!filtersMatch(r,{mine:true},now));
});

import {measures} from "../app/portal/aerospace/preview/executive-metrics.mjs";
test("AM reporting timeliness consumes the occurrence projection and flags unresolved evidence",()=>{
 const good=row({regulatory_reported_at:"2026-12-17T12:00Z",regulatory_reference:"REF123"});
 const pending=row({regulatory_decision:"not_assessed",regulatory_due_at:null});
 const exercise=row({title:"[TEST ONLY] Aircraft event"});
 const {cards}=measures({rows:[good,pending,exercise],audits:[],findings:[],actions:[],people:null,suppliers:null,currentApproval:()=>false,currentPerson:()=>false,day:"2026-12-18",now});
 assert.equal(cards[3].n,1);assert.equal(cards[3].total,1);assert.equal(cards[3].state,"watch");assert.equal(cards[3].value,"100%*");
});

test("checkbox filters use OR within a field and AND across fields",()=>{
 const a=row({key:"i:1",regulatory_authority:"EASA",criticality:"high",status:"reported"});
 const b=row({key:"i:2",regulatory_authority:"UK CAA",criticality:"medium",status:"investigating"});
 const c=row({key:"i:3",regulatory_authority:"FAA",criticality:"low",status:"closed",regulatory_decision:"not_required",regulatory_reason:"Documented assessment"});
 const rows=[a,b,c]; const match=filters=>rows.filter(r=>filtersMatch(r,filters,now)).map(r=>r.key);
 assert.deepEqual(match({references:[],authority:[],risk:[],status:[]}),["i:1","i:2","i:3"]);
 assert.deepEqual(match({authority:["EASA","UK CAA"],risk:["medium","high"],status:["Overdue","Not required"]}),["i:1","i:2"]);
 assert.deepEqual(match({references:["i:1","i:3"],authority:["EASA","UK CAA"]}),["i:1"]);
 assert.deepEqual(match({status:["Not required"],authority:["EASA","UK CAA"]}),[]);
 assert.deepEqual(match({authority:["EASA","UK CAA"],stage:"Investigation"}),["i:2"]);
 assert.equal(occurrenceFilterValue({},"authority",now),"To confirm");
 assert.equal(occurrenceFilterValue({},"risk",now),"unassessed");
});
test("status segment sizes and drilldown counts match the scoped cohort",()=>{
 const rows=[row({key:"a",status:"reported"}),row({key:"b",status:"pending"}),row({key:"c",status:"closed"}),row({key:"d",status:"investigating",title:"[TEST ONLY] example"})];
 const scoped=scopeRows(rows,"operations"),segments=occurrenceStageSegments(occurrenceStats(scoped,now).stages);
 assert.equal(segments.length,2);assert.equal(segments[0].start,0);
 assert.ok(Math.abs(segments.reduce((n,s)=>n+s.length,0)-100)<1e-9);
 for(const s of segments)assert.equal(scoped.filter(r=>filtersMatch(r,{stage:s.label},now)).length,s.count);
 assert.deepEqual(occurrenceStageSegments([["Report received",1]]),[{label:"Report received",count:1,start:0,length:100}]);
 assert.deepEqual(occurrenceStageSegments([]),[]);
});
