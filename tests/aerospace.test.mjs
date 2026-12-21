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
test("Aerospace action access fails closed before owner query and rejects secondary company",async()=>{
 const module=await import("../lib/aviation-commercial-access.mjs");
 const fn=new Function("createClient","getPortalAccess","workspaceSession","selectedCompanyWorkspace","aviationWorkspaceAllowed",file("access.js").split("export async")[1].replace(" function pilotContext","return async function pilotContext"));
 const verified={id:"user",email_confirmed_at:"2026-01-01"};
 for(const [user,entitled,groups,selection,org] of [
  [null,true,["people"],null,null],
  [{id:"user"},true,["people"],null,null],
  [verified,false,["people"],null,null],
  [verified,true,[],null,null],
  [verified,true,["people"],{secondary:true},null],
  [verified,true,["people"],{expired:true},null],
  [verified,true,["people"],null,{id:"other",owner_id:"stranger"}],
  [verified,true,["people"],{access:{organization:{id:"other"}}},{id:"org",owner_id:"user"}]
 ]){
  const check=fn(async()=>({auth:{getUser:async()=>({data:{user}})},from:()=>({select:()=>({eq:()=>({order:()=>({limit:()=>({maybeSingle:async()=>({data:org})})})})})})}),async()=>({aerospaceHub:entitled,workspaceGroups:groups}),async()=>({user}),async()=>selection,module.aviationWorkspaceAllowed);
  await assert.rejects(check("people"),/Authentication required|Access denied|Organisation unavailable/);
 }
 const check=fn(async()=>({auth:{getUser:async()=>({data:{user:verified}})},from:()=>({select:()=>({eq:()=>({order:()=>({limit:()=>({maybeSingle:async()=>({data:{id:"org",name:"Customer",owner_id:"user"}})})})})})})}),async()=>({aerospaceHub:true,workspaceGroups:["people"]}),async()=>({user:verified}),async()=>null,module.aviationWorkspaceAllowed);
 assert.deepEqual((await check("people")).org,{id:"org",name:"Customer"});
});
