import test from "node:test";
import assert from "node:assert/strict";
import {CADENCE_EVENT,DEFAULT_CADENCE,validateCadence,cadenceDue,latestCadences,nextScheduledCheck} from "../lib/aviation-regulatory-cadence.mjs";
const weekly={frequency:"weekly",weekday:1};
const obs=s=>({observed_at:s});
test("legacy site defaults to daily; unsupported intervals and malformed weekdays rejected",()=>{
 assert.deepEqual(validateCadence({frequency:"daily"}),DEFAULT_CADENCE);
 for(const v of ["6h","12h","",null])assert.throws(()=>validateCadence({frequency:v}));
 for(const v of [null,"",7,-1,"x",undefined,1.1,true])assert.throws(()=>validateCadence({frequency:"weekly",weekday:v}));
 assert.deepEqual(validateCadence({frequency:"weekly",weekday:"1"}),weekly);
});
test("weekly gate holds new observations until nominated UTC weekday, with daily catchup",()=>{
 const x=obs("2026-12-20T06:35:00Z");
 assert.equal(cadenceDue(x,weekly,"2026-12-20T07:00:00Z"),false);
 assert.equal(cadenceDue(x,weekly,"2026-12-21T06:35:00Z"),true);
 assert.equal(cadenceDue(x,weekly,"2026-12-22T06:35:00Z"),true);
 assert.equal(cadenceDue(obs("2026-12-21T06:34:00Z"),weekly,"2026-12-21T06:35:00Z"),true);
 assert.equal(cadenceDue(obs("2026-12-22T06:35:00Z"),weekly,"2026-12-27T06:35:00Z"),false);
 assert.equal(cadenceDue(obs("2026-12-22T06:35:00Z"),weekly,"2026-12-28T06:35:00Z"),true);
 assert.equal(cadenceDue(x,DEFAULT_CADENCE,"2026-12-20T07:00:00Z"),true);
 assert.equal(cadenceDue(x,DEFAULT_CADENCE,"2026-12-20T06:00:00Z"),false);
});
test("latest schedule revision isolated by organisation and site, not a routing revision",()=>{
 const a={organization_id:"a",site_id:"site",event_key:CADENCE_EVENT,revision:1,state:"active",settings:weekly};
 const rows=[a,{...a,revision:2,settings:DEFAULT_CADENCE},{...a,revision:3,state:"draft"},{...a,revision:8,event_key:"regulatory_change"},{...a,organization_id:"b",revision:3},{...a,site_id:"other",revision:3}];
 const map=latestCadences(rows);
 assert.deepEqual(map.get("a:site"),DEFAULT_CADENCE);
 assert.deepEqual(map.get("b:site"),weekly);
 assert.deepEqual(map.get("a:other"),weekly);
});
test("nominal next check is UTC, handles day rollover and weekly boundaries",()=>{
 assert.equal(nextScheduledCheck(DEFAULT_CADENCE,"2026-12-20T06:29:59Z"),"2026-12-20T06:30:00.000Z");
 assert.equal(nextScheduledCheck(DEFAULT_CADENCE,"2026-12-20T06:30:00Z"),"2026-12-21T06:30:00.000Z");
 assert.equal(nextScheduledCheck(weekly,"2026-12-20T08:30:00Z"),"2026-12-21T06:30:00.000Z");
 assert.equal(nextScheduledCheck(weekly,"2026-12-21T08:30:00Z"),"2026-12-28T06:30:00.000Z");
});
