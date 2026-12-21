import test from "node:test";
import assert from "node:assert/strict";
import {validateScope,latestRules,screenedChange,potentialChange,recipients,alertRows,MANAGEMENT_ROLES} from "../lib/aviation-regulatory-notifications.mjs";
const site={id:"S1",organization_id:"A"},other={id:"S2",organization_id:"A"};
const rule={id:"r",organization_id:"A",site_id:"S1",event_key:"regulatory_change",state:"active",revision:1,created_at:"2026-12-19T17:00:00Z",settings:{authorities:["EASA"],topics:["Part 145 / Maintenance"]}};
const obs={id:"o",source_id:"easa-decisions",tags:["Part 145 / Maintenance"],change_kind:"new",observed_at:"2026-12-20T06:30:00Z"};
const role=(key,sites=["S1"])=>({key,sites});
const manager=(id,org,roles,sites=["S1"],email=id+"@example.com")=>({id,user:"u-"+id,org,roles,sites,email});
const people=[
 manager("am","A",[role("aviation_accountable_manager"),role("aviation_safety_manager")]),
 manager("cm","A",[role("aviation_compliance_monitoring_manager")]),
 manager("wrong-org","B",[role("aviation_accountable_manager")]),
 manager("wrong-site","A",[role("aviation_safety_manager",["S2"])],["S2"]),
 manager("unrelated","A",[role("quality_manager")])
];
test("all three mandatory roles; multi-role recipient deduplicated",()=>{assert.deepEqual(MANAGEMENT_ROLES,[18,19,20]);const result=recipients(people,site);assert.equal(result.people.length,2);assert.equal(result.missing.length,0);assert.equal(result.people[0].matched.length,2)});
test("missing coverage never treated as success",()=>assert.deepEqual(recipients(people.slice(0,1),site).missing,["Compliance Monitoring Manager"]));
test("baseline never notified or screened",()=>assert.equal(potentialChange({...obs,change_kind:"baseline"},rule),false));
test("old new/revised observation screened but not notified before opt-in",()=>{const old={...obs,observed_at:"2026-12-18T00:00:00Z"};assert.equal(screenedChange(old,rule),true);assert.equal(potentialChange(old,rule),false)});
test("matching new and revised records only",()=>{assert.equal(potentialChange(obs,rule),true);assert.equal(potentialChange({...obs,change_kind:"revised"},rule),true);assert.equal(potentialChange({...obs,source_id:"ukcaa-ors9"},rule),false);assert.equal(potentialChange({...obs,tags:["Aerodromes"]},rule),false);assert.equal(potentialChange({...obs,tags:[]},rule),false)});
test("unclassified is opt-in manual screening",()=>assert.equal(potentialChange({...obs,tags:[]},{...rule,settings:{...rule.settings,topics:["Unclassified"]}}),true));
test("paused latest revision disables routing, drafts do not",()=>{assert.deepEqual(latestRules([rule,{...rule,id:"r2",revision:2,state:"paused"}]),[]);assert.deepEqual(latestRules([rule,{...rule,id:"r3",revision:3,state:"draft"}]),[rule])});
test("scope requires explicit known authorities and topics",()=>{assert.throws(()=>validateScope({authorities:[],topics:["Unclassified"]}));assert.throws(()=>validateScope({authorities:["EASA"],topics:["Invented"]}));assert.deepEqual(validateScope(rule.settings),rule.settings)});
test("only matching organisation/site, never already assessed",()=>{const rows=alertRows([obs,{...obs,id:"base",change_kind:"baseline"}],rule,people,site);assert.equal(rows.length,2);assert(rows.every(r=>r.organization_id==="A"&&r.site_id==="S1"&&r.observation_id==="o"));assert.deepEqual(alertRows([obs],rule,people,other),[]);assert.deepEqual(alertRows([obs],rule,people,site,new Set(["o"])),[])});

test("two separate user accounts sharing an email are not merged; ambiguous duplicate identity fails closed",()=>{
 const a=manager("a","A",[role("aviation_accountable_manager")],["S1"],"shared@example.com");
 const s=manager("s","A",[role("aviation_safety_manager")],["S1"],"shared@example.com");
 const c=manager("c","A",[role("aviation_compliance_monitoring_manager")],["S1"]);
 assert.equal(recipients([a,s,c],site).people.length,3);
 assert.deepEqual(recipients([a,{...a,id:"duplicate"},s,c],site).missing,["Accountable Manager"]);
});
test("additional frameworks require explicit coverage; malformed lists rejected",()=>{
 assert.throws(()=>validateScope({authorities:["FAA"],topics:["Unclassified"]}));
 assert.throws(()=>validateScope({authorities:"EASA",topics:["Unclassified"]}));
 assert.doesNotThrow(()=>validateScope({authorities:["FAA"],topics:["Unclassified"],coverageByAuthority:{FAA:["legislation"]}}));
});
