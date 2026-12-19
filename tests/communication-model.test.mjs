import test from "node:test";
import assert from "node:assert/strict";
import {events,resolve,current,classify} from "../lib/communication-model.mjs";
test("Site and organisation filters plus duplicate addresses",()=>{
 const site={id:"S",organization_id:"A",site_manager_person_id:1,hse_contact_person_id:1};
 const people=[1,2].map(id=>({id,org:"A",email:id+"@example.invalid",roles:[{key:"ims_manager",sites:[]}],sites:["S"]}));
 assert.equal(resolve([1,2,4],people,site).people.length,2);
 assert.equal(resolve([1,2,4],people,{...site,organization_id:"B"}).people.length,0);
 assert.equal(resolve([1,2,4],people,{...site,id:"B"}).missing.length,3);
});
test("Current role and dates",()=>{
 const role={status:"authorised",authorised_at:"2026-01-01",authorised_by:"manager"};
 for(const status of ["suspended","withdrawn","proposed","expired"])assert(!current({...role,status}));
 assert(!current({...role,expires_at:"2026-01-01"},"2026-12-16"));
 assert(current(role));
});
for(const [key,e] of Object.entries(events))test("Route "+key,()=>{
 if(key==="regulatory_change"){assert.deepEqual(e[2],[18,19,20]);assert(!classify({domains:["quality"],intake_details:{aviation:true}}).includes(key));return;}
 if(key==="finding_l1"){assert.deepEqual(e[2],[18,19,20,3,4]);assert(!events.finding_l2);assert.deepEqual(classify({domains:["quality"],intake_details:{aviation:true}}),["aviation"]);return;}
 const category=({escape:"quality_escape",breach:"disclosure",outage:"it_outage",recovery:"recovery_target",activation:"plan_activation"})[key]||key;
 const domains=[key==="escape"?"quality":["health_safety","business_continuity","information_security","quality"][e[0]]];
 assert.deepEqual(classify({domains,report_type:key,intake_details:{categories:[{category}],aviation:key==="aviation"}}),[key]);
});
test("Mixed security event stays restricted",()=>assert.deepEqual(classify({domains:["health_safety","information_security"],report_type:"accident"}),["cyber"]));
test("Deputy requires explicit selection, matching site and incident access",()=>{
 const site={id:"A",organization_id:"org"};
 const person={id:1,email:"info@rpgexcellence.com",org:"org",sites:["A","B"],roles:[{key:"aviation_deputy_accountable_manager",sites:["A"]}]};
 assert(events.aviation[2].includes(21));
 assert.deepEqual(resolve([21],[person],site).people[0].matched,["Deputy Accountable Manager"]);
 assert.equal(resolve([18],[person],site).people.length,0);
 assert.equal(resolve([21],[person],{...site,id:"B"}).people.length,0);
 assert.equal(resolve([21],[{...person,sites:[]}],site).people.length,0);
});