import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {aviationOwnerEntitlement,aviationPortalAccess,aviationWorkspaceAllowed,aviationProfile,aviationNativeWriteAllowed,hasPortfolioAppointment,AVIATION_CUSTOMER_PLANS} from "../lib/aviation-commercial-access.mjs";
const now=Date.parse("2026-12-21T00:00:00Z");
const sub=(plan="professional",extra={})=>({plan,owner_id:"u",subscriber_owner_id:"u",access_source:"direct_subscription",status:"active",current_period_end:"2099-01-01",...extra});
const u={id:"u",email_confirmed_at:"2026-01-01"},org={id:"o",owner_id:"u"},ctx={isOwner:true,organization:org};
test("commercial eligibility is restricted to the selected paid plans and valid trials",()=>{
 for(const plan of ["starter","professional","consultant","platform_admin","unknown"])assert.equal(aviationOwnerEntitlement(sub(plan),"u",now),AVIATION_CUSTOMER_PLANS.includes(plan));
 assert.equal(aviationOwnerEntitlement(sub("professional",{status:"trialing"}),"u",now),true);
 for(const status of ["canceled","past_due","unpaid","incomplete"])assert.equal(aviationOwnerEntitlement(sub("professional",{status}),"u",now),false);
 for(const expiry of ["2026-12-20","2026-12-21","garbage"])assert.equal(aviationOwnerEntitlement(sub("professional",{current_period_end:expiry}),"u",now),false);
 assert.equal(aviationOwnerEntitlement(sub("professional",{current_period_end:null,trial_end:"2026-12-20"}),"u",now),false);
});

const staff={id:"staff",email_confirmed_at:"2026-01-01"};
const person={id:"p",user_id:staff.id,organization_id:org.id,account_type:"system",account_status:"active"};
const grant=(module_key,access_level="review",extra={})=>({module_key,access_level,person_id:person.id,organization_id:org.id,scope_type:"organisation",scope_values:[],...extra});
const staffCtx={organization:org,person,isOwner:false,permissions:[grant("aerospace_hub"),grant("internal_audit")]};
const args={user:staff,subscription:null,ownerSubscription:sub(),organizationAccess:staffCtx,workspaceGroups:["audits"]};
test("paid owner and platform owner retain access but inherited owner policies do not open own unrelated companies",()=>{
 assert.equal(aviationPortalAccess({user:u,subscription:sub(),organizationAccess:ctx}),true);
 assert.equal(aviationPortalAccess({user:{id:u.id},subscription:sub(),organizationAccess:ctx}),false);
 assert.equal(aviationPortalAccess({user:u,subscription:sub("professional",{access_source:"organization_subscription"}),organizationAccess:ctx}),false);
 assert.equal(aviationPortalAccess({user:u,subscription:sub(),organizationAccess:{...ctx,organization:{...org,owner_id:"other"}}}),false);
 const platform=sub("platform_admin",{access_source:"rpg_platform_administrator"});
 assert.equal(aviationPortalAccess({user:u,subscription:platform,organizationAccess:null}),true);
 assert.equal(aviationPortalAccess({user:u,subscription:platform,organizationAccess:ctx}),true);
});
test("staff can enter only an explicitly granted paid company and only with active verified membership",()=>{
 assert.equal(aviationProfile(args).level,"review");
 for(const a of [
  {...args,user:{id:staff.id}},
  {...args,ownerSubscription:sub("starter")},
  {...args,ownerSubscription:sub("professional",{owner_id:"other"})},
  {...args,ownerSubscription:sub("professional",{status:"canceled"})},
  {...args,organizationAccess:{...staffCtx,person:{...person,account_status:"suspended"}}},
  {...args,organizationAccess:{...staffCtx,person:{...person,account_type:"directory"}}},
  {...args,organizationAccess:{...staffCtx,person:{...person,user_id:"someone"}}},
  {...args,organizationAccess:{...staffCtx,person:{...person,organization_id:"other"}}},
  {...args,organizationAccess:{...staffCtx,isCompanyAdministrator:true,permissions:[]}},
  {...args,organizationAccess:{...staffCtx,permissions:[grant("aerospace_hub","admin",{scope_type:"site"})]}},
  {...args,organizationAccess:{...staffCtx,permissions:[grant("aerospace_hub","admin",{organization_id:"other"})]}},
  {...args,organizationAccess:{...staffCtx,permissions:[grant("aerospace_hub","admin",{scope_values:["site"]})]}},
  {...args,organizationAccess:{...staffCtx,permissions:[grant("aerospace_hub","none")]}}
 ])assert.equal(aviationProfile(a),null);
});
test("scope and independent module permissions constrain portfolio projection",()=>{
 assert.deepEqual(aviationProfile(args).groups,["audits"]);
 for(const grant2 of [grant("internal_audit","admin",{scope_type:"site"}),grant("internal_audit","admin",{scope_type:"assigned_records"}),grant("internal_audit","admin",{organization_id:"other"}),grant("internal_audit","admin",{person_id:"someone"})]){
  assert.deepEqual(aviationProfile({...args,organizationAccess:{...staffCtx,permissions:[grant("aerospace_hub","admin"),grant2]}}).groups,[]);
 }
 assert.deepEqual(aviationProfile({...args,workspaceGroups:[]}).groups,[]);
});
test("six levels enforce cumulative access plus separate underlying permission",()=>{
 const ranks=["none","view","contribute","review","approve","admin"];
 for(let i=1;i<ranks.length;i++){
  const profile=aviationProfile({...args,organizationAccess:{...staffCtx,permissions:[grant("aerospace_hub",ranks[i]),grant("internal_audit","review")]}});
  for(let j=1;j<ranks.length;j++)assert.equal(aviationNativeWriteAllowed(profile,"audits",ranks[j]),j<=i&&j<=3);
 }
});
test("site-restricted and expired appointments cannot perform company-wide decisions",()=>{
 const a={function_key:"aviation_safety_manager",status:"authorised",authorised_at:"2026-01-01",authorised_by:"u",expires_at:"2027-01-01",standards_scope:["UK CAA"],aviation_details:{effective:"2026-01-01",acceptance:"Accepted",site_ids:["a","b"]}};
 assert.equal(hasPortfolioAppointment([a],[a.function_key],["a","b"],"2026-12-22"),true);
 for(const record of [{...a,status:"suspended"},{...a,expires_at:"2026-01-02"},{...a,aviation_details:{...a.aviation_details,site_ids:["a"]}},{...a,aviation_details:{...a.aviation_details,site_ids:[]}}, {...a,aviation_details:{...a.aviation_details,acceptance:"Pending"}}])assert.equal(hasPortfolioAppointment([record],[a.function_key],["a","b"],"2026-12-22"),false);
});
test("actions bind profile, organisation, workspace selection and required module level",()=>{
 const profile=aviationProfile(args),ok={user:staff,organization:org,access:{aerospaceHub:true,aviationProfile:profile},group:"audits",minimum:"review"};
 assert.equal(aviationWorkspaceAllowed(ok),true);
 for(const next of [{...ok,selection:{secondary:true}},{...ok,selection:{expired:true}},{...ok,selection:{access:{organization:{id:"other"}}}},{...ok,organization:{...org,id:"other"}},{...ok,minimum:"admin"},{...ok,group:"people"},{...ok,access:{aerospaceHub:false,aviationProfile:profile}}])assert.equal(aviationWorkspaceAllowed(next),false);
});
test("shared scanning stays restricted to platform administrators and dispatch checks owner subscription",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("app/portal/aerospace/preview/regulatory-monitor-actions.js"),/if\(!access\.platformAdministrator\)throw Error/);
 assert.match(read("lib/aviation-regulatory-notification-server.js"),/aviationOwnerEntitlement\(await getUserSubscription\(owner.owner_id\),owner.owner_id\)/);
 assert.match(read("app/portal/aerospace/preview/layout.js"),/if\(!access\.aerospaceHub\|\|!access\.aviationProfile\?\.organizationId\) notFound/);
 assert.match(read("components/PortalWorkspace.js"),/access\?\.aerospaceHub&&!access\?\.secondaryWorkspace/);
});
