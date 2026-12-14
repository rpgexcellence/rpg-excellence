import test from "node:test";
import assert from "node:assert/strict";
import {roles,lookup,groups,classify,due,scoped} from "../lib/aviation-roles.mjs";
const now="2026-12-14",active={account_status:"active"},credential={status:"authorised",authorised_at:now,authorised_by:"admin"};
test("33 unique positions across four aviation groups",()=>{
 assert.equal(roles.length,33);assert.equal(new Set(roles.map(x=>x.key)).size,33);
 assert.equal(new Set(roles.map(x=>x.group)).size,groups.length);
 for(const r of roles){assert.match(r.key,/^aviation_[a-z_]+$/);assert.ok(r.duty);assert.ok(lookup(r.key));assert.ok(scoped({function_key:r.key}))}
 assert.ok(!lookup("company_administrator"));
});
test("retain shared verifier and aviation credential scope",()=>{
 assert.ok(scoped({function_key:"regulatory_verifier"}));
 assert.ok(scoped({standards_scope:["UK Part 145"]}));
 assert.ok(!scoped({standards_scope:["ISO 9001"]}));
});
test("only active, in-date and authorised credentials count as current",()=>{
 assert.equal(classify(credential,active,now),"current");
 assert.equal(classify(credential,{account_status:"suspended"},now),"inactive");
 assert.equal(classify({...credential,aviation_details:{effective:"2027-01-01"}},active,now),"scheduled");
 for(const status of ["suspended","proposed","expired","withdrawn"])assert.equal(classify({...credential,status},active,now),status);
 assert.equal(classify({...credential,expires_at:"2026-12-13"},active,now),"expired");
});
test("expiry includes today and day 30 only within horizon",()=>{
 for(const [expires_at,expected] of [["2026-12-13",false],[now,true],["2027-01-13",true],["2027-01-14",false],[null,false]])assert.equal(due({expires_at},now),expected)
});
