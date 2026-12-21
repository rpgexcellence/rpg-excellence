import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {SOURCES} from "../lib/aviation-regulatory-sources.mjs";
import {potentialChange} from "../lib/aviation-regulatory-notifications.mjs";
const db=new PGlite();
const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const [org,other,site,otherSite,rule,person,user,base,change,otherPerson,otherUser]=[1,2,3,4,5,6,7,8,9,10,11].map(id);
try{
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create table public.organizations(id uuid primary key, owner_id uuid);
 create table public.organization_sites(id uuid primary key,organization_id uuid,status text);
 create table public.organization_people(id uuid primary key,organization_id uuid,user_id uuid,account_status text,site_id uuid);
 create table public.organization_person_authorizations(id uuid primary key default gen_random_uuid(),organization_id uuid,person_id uuid,function_key text,status text,authorised_at timestamptz,authorised_by uuid,expires_at date,aviation_details jsonb);
 create table public.communication_rules(id uuid primary key,organization_id uuid,site_id uuid,event_key text,revision int,state text,settings jsonb,created_at timestamptz);
 create table public.aviation_regulatory_observations(id uuid primary key,source_id text,change_kind text,observed_at timestamptz,tags jsonb,publication_kind text);
 create table public.aviation_regulatory_reviews(linked_reference text,rationale text,owner_name text,handoff text,decision text);
 grant select on public.organizations,public.organization_sites,public.organization_people,public.organization_person_authorizations,public.communication_rules,public.aviation_regulatory_observations to service_role;
 `);
 await db.query("insert into organizations values($1,$2),($3,$4)",[org,user,other,otherUser]);
 await db.query("insert into organization_sites values($1,$2,'active'),($3,$4,'active')",[site,org,otherSite,other]);
 await db.query("insert into organization_people values($1,$2,$3,'active',$4),($5,$6,$7,'active',$8)",[person,org,user,site,otherPerson,other,otherUser,otherSite]);
 await db.query("insert into organization_person_authorizations(organization_id,person_id,function_key,status,authorised_at,authorised_by,aviation_details) values($1,$2,'aviation_accountable_manager','authorised',now(),$3,$4)",[org,person,user,JSON.stringify({site_ids:[site]})]);
 await db.query("insert into communication_rules values($1,$2,$3,'regulatory_change',1,'active',$4,'2026-12-19')",[rule,org,site,JSON.stringify({authorities:["EASA"],topics:["Part 145 / Maintenance"]})]);
 await db.query("insert into aviation_regulatory_observations values($1,'easa-decisions','baseline','2026-12-20',$3,'Agency decision'),($2,'easa-decisions','new','2026-12-20',$3,'Agency decision')",[base,change,JSON.stringify(["Part 145 / Maintenance"])]);
 await db.exec(await readFile(new URL("../supabase/migrations/20261220063847_aviation_regulatory_management_notifications.sql",import.meta.url),"utf8"));
 await db.exec("set role service_role");
 const insert=(observation=change,o=org,s=site,p=person,u=user)=>db.query("insert into aviation_regulatory_alerts(organization_id,site_id,rule_id,observation_id,person_id,user_id,roles) values($1,$2,$3,$4,$5,$6,array['Accountable Manager']) on conflict(organization_id,observation_id,user_id) do nothing returning id",[o,s,rule,observation,p,u]);
 await assert.rejects(insert(base),/Invalid regulatory alert scope/);
 await assert.rejects(insert(change,other,otherSite,otherPerson,otherUser),/Invalid regulatory alert scope/);
 await assert.rejects(insert(change,org,site,otherPerson,otherUser),/Invalid regulatory alert scope/);
 const result=await insert();assert.equal(result.rows.length,1);
 assert.equal((await insert()).rows.length,0);
 const alert=result.rows[0].id;
 await assert.rejects(db.query("update aviation_regulatory_alerts set organization_id=$1 where id=$2",[other,alert]),e=>e.code==="42501");
 await assert.rejects(db.query("update aviation_regulatory_alerts set status='accepted' where id=$1",[alert]),/check constraint/i);
 await db.query("update aviation_regulatory_alerts set status='accepted',provider_id='test-provider',ack_at=now() where id=$1",[alert]);
 assert.equal((await db.query("select status from aviation_regulatory_alerts where id=$1",[alert])).rows[0].status,"accepted");
 await db.exec("reset role");await db.query("update organization_person_authorizations set status='withdrawn' where person_id=$1",[person]);await db.exec("set role service_role");
 await assert.rejects(insert(),/Invalid regulatory alert scope/);
 await db.exec("reset role");
 for(const r of ["anon","authenticated"]){await db.exec("set role "+r);await assert.rejects(db.query("select * from aviation_regulatory_alerts"),e=>e.code==="42501");await assert.rejects(db.query("select * from aviation_regulatory_notification_health"),e=>e.code==="42501");await db.exec("reset role")}
 // Exercise release migration using the real constraint trigger for all adapters.
 await db.exec(await readFile(new URL("../supabase/migrations/20261221143309_aviation_regulatory_release_hardening.sql",import.meta.url),"utf8"));
 await db.query("update organization_person_authorizations set status='authorised' where person_id=$1",[person]);
 const ins=(ruleId,observation,o=org,s=site,p=person,u=user,roles=["Accountable Manager"])=>db.query("insert into aviation_regulatory_alerts(organization_id,site_id,rule_id,observation_id,person_id,user_id,roles) values($1,$2,$3,$4,$5,$6,$7) on conflict(organization_id,observation_id,user_id) do nothing returning id",[o,s,ruleId,observation,p,u,roles]);
 let ix=20;
 for(const source of SOURCES){
  const obsId=id(ix++),ruleId=id(ix++),settings={authorities:[source.authority],topics:["Unclassified"],coverageByAuthority:{[source.authority]:source.coverage}};
  await db.query("insert into communication_rules values($1,$2,$3,'regulatory_change',$5,'active',$4,'2026-12-19')",[ruleId,org,site,JSON.stringify(settings),ix]);
  await db.query("insert into aviation_regulatory_observations values($1,$2,'new','2026-12-20','[]',$3)",[obsId,source.id,source.kind]);
  assert.equal(potentialChange({source_id:source.id,change_kind:"new",observed_at:"2026-12-20",publication_kind:source.kind,tags:[]},{state:"active",created_at:"2026-12-19",settings}),true,source.id);
  await db.exec("set role service_role");
  await assert.rejects(ins(ruleId,obsId,org,site,person,user,["Safety Manager"]),/Invalid regulatory alert scope/);
  await assert.rejects(ins(ruleId,obsId,other,otherSite,otherPerson,otherUser),/Invalid regulatory alert scope/);
  assert.equal((await ins(ruleId,obsId)).rows.length,1,source.id);
  assert.equal((await ins(ruleId,obsId)).rows.length,0,source.id);
  await db.exec("reset role");
 }
 // FAA rule cannot qualify under an unselected consultation level;
 // additional authorities require explicit coverage; paused rule remains blocked.
 const faa=id(ix++),proposalRule=id(ix++),legacyRule=id(ix++),activeRule=id(ix++),pausedRule=id(ix++);
 await db.query("insert into aviation_regulatory_observations values($1,'faa-register','new','2026-12-20','[]','Federal Register rule')",[faa]);
 for(const [rid,settings,state] of [[proposalRule,{authorities:["FAA"],topics:["Unclassified"],coverageByAuthority:{FAA:["proposal"]}},"active"],[legacyRule,{authorities:["FAA"],topics:["Unclassified"]},"active"],[activeRule,{authorities:["FAA"],topics:["Unclassified"],coverageByAuthority:{FAA:["legislation"]}},"active"],[pausedRule,{authorities:["FAA"],topics:["Unclassified"],coverageByAuthority:{FAA:["legislation"]}},"paused"]]){
  await db.query("insert into communication_rules values($1,$2,$3,'regulatory_change',$5,$6,$4,'2026-12-19')",[rid,org,site,JSON.stringify(settings),++ix,state]);
  await db.exec("set role service_role");
  if(rid!==activeRule)await assert.rejects(ins(rid,faa),/Invalid regulatory alert scope/);
  if(rid===pausedRule)await assert.rejects(ins(activeRule,faa),/Invalid regulatory alert scope/);
  await db.exec("reset role");
 }
 for(const role of ["anon","authenticated"]){await db.exec("set role "+role);await assert.rejects(ins(activeRule,faa),e=>e.code==="42501");await db.exec("reset role")}
 await assert.rejects(db.query("insert into aviation_regulatory_reviews values('  ','Synthetic rationale','Reviewer','No handoff','Not applicable')"),/check constraint/i);
 await db.query("insert into aviation_regulatory_reviews values('TEST-EVIDENCE','Synthetic rationale','','No handoff','Not applicable')");
 console.log("PASS 11 official adapter routes, exact publication coverage, legacy restrictions, claimed appointment, paused rules, evidence and no public access");
 console.log("PASS isolated regulatory notification scope, deduplication, immutable identity, delivery receipt, withdrawn appointment and denied public access");
}finally{await db.close()}
