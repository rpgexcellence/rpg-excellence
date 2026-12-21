import test from "node:test";import assert from "node:assert/strict";import {runRegulatoryScanCore} from "../lib/aviation-regulatory-scan-core.mjs";
const sources=[{id:"official-ok"},{id:"official-fail"},{id:"persistence-fail"}];
test("controlled scan uses database lease, records failures, dispatches only on scheduled invocation",async()=>{
 let lease=true,dispatched=0,calls=[];
 const db={rpc:async(k,p)=>{calls.push([k,p]);if(k==="claim_aviation_regulatory_scan")return {data:lease?"2026-12-21T06:30:00Z":null};if(p.p_source==="persistence-fail")return {error:{message:"test storage unavailable"}};return {data:p.p_items?.length||0}}};
 const deps={sources,fetchListing:async s=>{if(s.id==="official-fail")throw Error("HTTP 403");return [{title:"Synthetic"}]},dispatchRegulatoryNotifications:async()=>{dispatched++;return {status:"Processed"}}};
 const result=await runRegulatoryScanCore(db,{origin:"scheduled"},deps);
 assert.equal(result.status,"Incomplete");assert.equal(dispatched,1);assert.deepEqual(result.results.map(r=>r.status),["Recorded","Scan failed","Persistence failed"]);assert.equal(calls.find(([,p])=>p.p_source==="official-fail")[1].p_error,"HTTP 403");
 await runRegulatoryScanCore(db,{origin:"administrator",actor:"fixture"},deps);assert.equal(dispatched,1);
 lease=false;const limited=await runRegulatoryScanCore(db,{origin:"scheduled"},deps);assert.equal(limited.status,"Rate limited");assert.equal(dispatched,1);
});
