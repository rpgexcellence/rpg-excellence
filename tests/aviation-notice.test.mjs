import test from "node:test";
import assert from "node:assert/strict";
import {checkpoint,decisions,dispatch,routing,routes} from "../lib/aviation-notice.mjs";
import {selectEvidence} from "../app/portal/aerospace/preview/evidence.mjs";
const now=Date.parse("2026-12-14T12:00Z");
function form(data={}){
 const f=new FormData();
 for(const [k,v] of Object.entries({authority:"UK CAA",finding:"Level 2",decision:decisions[1],aware:"2026-12-13T12:00",...data}))f.set("av_"+k,v);
 return f;
}
test("72 hours from awareness even across year boundary",()=>{
 const a=checkpoint(form({aware:"2026-12-31T10:10",finding:"Level 1"}),Date.parse("2026-12-31T11:00Z"));
 assert.equal(a.due,"2027-01-03T10:10:00.000Z");
 assert.equal(a.decision,decisions[1]);
});
test("future awareness, invalid grade and overdue commitments blocked",()=>{
 for(const x of [{aware:"2026-12-15T12:00"},{finding:"Urgent"},{aware:"2026-12-11T12:00"},{decision:decisions[4]}])assert.throws(()=>checkpoint(form(x),now));
});
test("already submitted needs external evidence and records late reports",()=>{
 const d={decision:decisions[0],aware:"2026-12-08T12:00",sent:"2026-12-14T10:00"};
 assert.throws(()=>checkpoint(form(d),now));
 assert.ok(checkpoint(form({...d,reference:"EXAMPLE"}),now).late);
});
test("Hub finds explicitly flagged reports regardless of wording",()=>{
 const aviation=checkpoint(form(),now);
 const r={id:"x",title:"Example",intake_details:{aviation}};
 assert.equal(selectEvidence([r],3,5)[0].due,"2026-12-16T12:00:00.000Z");
 aviation.sent="2026-12-14T10:00Z";
 assert.equal(selectEvidence([r],3,5)[0].due,null);
});
const rows=Object.keys(routes).map((function_key,i)=>({organization_id:"a",function_key,status:"authorised",authorised_at:"2026-12-01",authorised_by:"user",organization_people:{account_status:"active",organization_id:"a",email:"example"+Math.min(i,3)+"@example.org"}}));
const plan=r=>routing(r,"a","2026-12-14");
test("five functions, four unique mailboxes, no missing coverage",()=>{
 assert.equal(plan(rows).recipients.size,4);assert.deepEqual(plan(rows).missing,[]);
});
test("reject expired, cross-organisation and suspended assignments",()=>{
 const a=rows[0];
 assert.equal(plan([{...a,expires_at:"2026-11-01"},{...a,organization_id:"b"},{...a,status:"suspended"},{...a,organization_people:{...a.organization_people,organization_id:"b"}}]).recipients.size,0);
});
test("isolated immediate sends count failures and expose no case narrative",async()=>{
 const calls=[];
 const r=await dispatch(plan(rows),"example","fake","test",async(url,o)=>{
  calls.push(o);assert.equal(JSON.parse(o.body).to.length,1);
  if(calls.length===2)throw Error("timeout");
  return {ok:true,json:async()=>({id:"mock"})};
 });
 assert.equal(calls.length,4);assert.equal(r.accepted,3);assert.equal(r.failed,1);
});
test("no key never claims acceptance",async()=>{
 const r=await dispatch(plan(rows),"example","","",()=>{throw Error()});assert.equal(r.accepted,0);assert.equal(r.failed,4);
});
