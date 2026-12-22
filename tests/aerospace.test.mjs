import test from "node:test";
import assert from "node:assert/strict";
import {selectEvidence,bucket,scope,aviation} from "../app/portal/aerospace/preview/evidence.mjs";
import {readFileSync} from "node:fs";
const file=name=>readFileSync(new URL("../app/portal/aerospace/preview/"+name,import.meta.url),"utf8");
test("date buckets across year boundary",()=>{
 for(const [day,label] of [[null,"Undated"],["2026-12-13","Overdue"],["2026-12-14","Today"],["2027-01-13","Next 30 days"],["2027-01-14","Later"]])assert.equal(bucket(day,"2026-12-14"),label);
});
test("all six register adapters select aviation and reject unrelated rows",()=>{
 for(const [id,field] of ["standard","title","title","title","asset_name","title"].entries()){
 const rows=["AS9100D","ISO 9001"].map(v=>({[field]:v,id,description:"private"}));
 const chosen=selectEvidence(rows,id,11);
 assert.equal(chosen.length,1);
 assert.ok(!JSON.stringify(chosen).includes("private"));
 }
 assert.equal(Object.keys(scope).length,7);
});
test("document scopes separate expositions, capability and product",()=>{
 const rows=["UK MOE","EASA approval","Aircraft conformity","General handbook"].map((title,id)=>({id,title}));
 for(const [i,w] of [3,4,6].entries())assert.deepEqual(selectEvidence(rows,2,w).map(r=>r.title),[rows[i].title]);
});
test("reported notifications and closed changes leave the active deadline queue",()=>{
 assert.equal(selectEvidence([{title:"Aircraft",regulatory_reported_at:"2026-10-01",regulatory_due_at:"2026-10-02"}],3,5)[0].due,null);
 assert.equal(selectEvidence([{title:"AS9100",status:"closed",target_date:"2026-10-02"}],5,8)[0].due,null);
});
test("Aerospace server action verifies identity, workspace and exact organisation before returning",async()=>{
 const module=await import("../lib/aviation-commercial-access.mjs");
 const body=file("access.js").split("export async function pilotContext")[1].split("export async function appointmentAllowed")[0];
 const fn=new Function("createClient","getPortalAccess","workspaceSession","selectedCompanyWorkspace","getOrganizationAccess","aviationWorkspaceAllowed","return async function pilotContext"+body);
 const user={id:"user",email_confirmed_at:"2026-01-01"},org={id:"org",name:"Customer",owner_id:"user"};
 const profile={level:"owner",actorId:user.id,organizationId:"org",ownerId:"user",groups:["people"],groupLevels:{}};
 const check=(u=user,access={aerospaceHub:true,aviationProfile:profile},selection=null,ctx={user,organization:org},session=user)=>fn(async()=>({auth:{getUser:async()=>({data:{user:u}})}}),async()=>access,async()=>({user:session}),async()=>selection,async()=>ctx,module.aviationWorkspaceAllowed);
 assert.deepEqual((await check()("people")).org,{id:"org",name:"Customer"});
 for(const call of [check(null),check({id:"user"}),check(user,{aerospaceHub:false}),check(user,undefined,{secondary:true}),check(user,undefined,{expired:true}),check(user,undefined,{access:{organization:{id:"other"}}}),check(user,undefined,null,{user,organization:{...org,id:"other"}}),check(user,undefined,null,{user:{id:"other"},organization:org}),check(user,undefined,null,undefined,{id:"other"})])await assert.rejects(call("people"),/Authentication required|Access denied/);
});
