import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {aviationOwnerEntitlement,aviationPortalAccess,aviationWorkspaceAllowed,AVIATION_CUSTOMER_PLANS} from "../lib/aviation-commercial-access.mjs";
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
test("unconfirmed users, inherited subscriptions, company staff and cross-owner plans cannot gain Hub access",()=>{
 for(const input of [
  {user:{id:"u"},subscription:sub(),organizationAccess:ctx},
  {user:u,subscription:sub("professional",{access_source:"organization_subscription"}),organizationAccess:ctx},
  {user:u,subscription:sub("professional",{owner_id:"different"}),organizationAccess:ctx},
  {user:u,subscription:sub("professional",{subscriber_owner_id:"different"}),organizationAccess:ctx},
  {user:u,subscription:sub(),organizationAccess:{...ctx,isOwner:false,isCompanyAdministrator:true}},
  {user:u,subscription:sub(),organizationAccess:{...ctx,organization:{id:"o",owner_id:"different"}}}
 ])assert.equal(aviationPortalAccess(input),false);
 assert.equal(aviationPortalAccess({user:u,subscription:sub(),organizationAccess:ctx}),true);
});
test("platform administrators retain access without conferring administrator status on customers",()=>{
 const admin=sub("platform_admin",{access_source:"rpg_platform_administrator"});
 assert.equal(aviationPortalAccess({user:u,subscription:admin,organizationAccess:null}),true);
 assert.equal(aviationOwnerEntitlement(admin,"different",now),false);
 assert.equal(aviationPortalAccess({user:u,subscription:sub("platform_admin"),organizationAccess:ctx}),false);
});
test("organisation ownership and module gates are independently required for actions",()=>{
 const ok={user:u,organization:org,access:{aerospaceHub:true,workspaceGroups:["audits"]},group:"audits"};
 assert.equal(aviationWorkspaceAllowed(ok),true);
 for(const next of [
  {...ok,selection:{secondary:true}},
  {...ok,selection:{expired:true}},
  {...ok,selection:{access:{organization:{id:"other"}}}},
  {...ok,organization:{id:"o",owner_id:"other"}},
  {...ok,access:{aerospaceHub:true,workspaceGroups:[]}},
  {...ok,access:{aerospaceHub:false,workspaceGroups:["audits"]}}
 ])assert.equal(aviationWorkspaceAllowed(next),false);
});
test("shared scanning stays restricted to platform administrators and dispatch checks owner subscription",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(read("app/portal/aerospace/preview/regulatory-monitor-actions.js"),/if\(!access\.platformAdministrator\)throw Error/);
 assert.match(read("lib/aviation-regulatory-notification-server.js"),/aviationOwnerEntitlement\(await getUserSubscription\(owner.owner_id\),owner.owner_id\)/);
 assert.match(read("app/portal/aerospace/preview/layout.js"),/if\(!access\.aerospaceHub\) notFound/);
 assert.match(read("components/PortalWorkspace.js"),/access\?\.aerospaceHub&&!access\?\.secondaryWorkspace/);
});
