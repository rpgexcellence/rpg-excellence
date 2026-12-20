import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";

const db=new PGlite();
const org="10000000-0000-0000-0000-000000000001", other="10000000-0000-0000-0000-000000000002";
const actor="20000000-0000-0000-0000-000000000001", otherActor="20000000-0000-0000-0000-000000000002";
const source="easa-decisions";
const item=(url,fingerprint)=>({url,title:"Synthetic test publication",excerpt:"Test only",published:"19 December 2026",kind:"Agency decision",tags:["Part 145"],fingerprint:fingerprint.repeat(64)});
const a=item("https://www.easa.europa.eu/en/document-library/agency-decisions/test-a","a"), b=item("https://www.easa.europa.eu/en/document-library/agency-decisions/test-b","b"), revised={...a,title:"Synthetic revision",fingerprint:"c".repeat(64)};
const claim=async(origin="administrator",id=actor)=>(await db.query("select public.claim_aviation_regulatory_scan($1,$2)::text as started",[origin,id])).rows[0].started;
const record=async(started,items,error=null,id=source)=>(await db.query("select public.record_aviation_regulatory_scan($1,$2::timestamptz,$3::jsonb,$4) as n",[id,started,items===null?null:JSON.stringify(items),error])).rows[0].n;
const advance=async()=>{await db.exec("reset role; update public.aviation_regulatory_scan_claim set claimed_at=clock_timestamp()-interval '6 minutes'; set role service_role;");return claim()};
const rows=async()=> (await db.query("select change_kind,publication_url,fingerprint,previous_fingerprint from public.aviation_regulatory_observations order by observed_at,publication_url")).rows;
try{
 await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create table public.organizations(id uuid primary key,owner_id uuid not null); grant select on public.organizations to service_role;");
 await db.query("insert into public.organizations values($1,$2),($3,$4)",[org,actor,other,otherActor]);
 await db.exec(await readFile(new URL("../supabase/migrations/20261219164746_aviation_regulatory_monitoring.sql",import.meta.url),"utf8"));
 await db.exec("set role service_role");
 let first=await claim();assert.ok(first);assert.equal(await claim(),null);
 await assert.rejects(record("2000-01-01T00:00:00Z",[a]),/lease/i);
 assert.equal(await record(first,[a]),1);
 assert.equal(await record(first,[a]),0,"same invocation cannot duplicate");
 assert.equal((await rows())[0].change_kind,"baseline");
 let second=await advance();assert.ok(second);assert.equal(await record(second,[a]),0,"unchanged listing");
 let third=await advance();assert.equal(await record(third,[revised,b]),2);
 const observations=await rows();assert.deepEqual(observations.map(r=>r.change_kind),["baseline","revised","new"]);
 assert.equal(observations[1].previous_fingerprint,a.fingerprint);
 await assert.rejects(record(second,[a]),/lease/i);
 let fourth=await advance();assert.equal(await record(fourth,null,"HTTP 503"),0);
 const health=(await db.query("select status,last_success_at,last_attempt_at,last_count,error from public.aviation_regulatory_scan_state where source_id=$1",[source])).rows[0];
 assert.equal(health.status,"error");assert.equal(health.last_count,2);assert.equal(health.error,"HTTP 503");assert.ok(new Date(health.last_attempt_at)>=new Date(health.last_success_at));assert.equal((await rows()).length,3);
 let fifth=await advance();assert.equal(await record(fifth,[b]),0,"absence of old entry does not imply withdrawal");
 assert.equal((await rows()).length,3);
 const obs=(await db.query("select id from public.aviation_regulatory_observations where change_kind='revised'")).rows[0].id;
 const review=(o,u,decision="Applicable — action required",owner="Named reviewer",target="2027-01-15",handoff="Audit programme")=>db.query("select public.record_aviation_regulatory_review($1,$2,$3,$4,$5,$6,$7,$8,$9)",[o,u,obs,decision,"Synthetic rationale for test",handoff,owner,target,"TEST"]);
 await assert.rejects(review(other,actor),/access denied/i);await assert.rejects(review(org,actor,"Applicable — action required","",null,"No handoff"),/check constraint/i);
 await review(org,actor);await review(other,otherActor,"Not applicable","",null,"No handoff");
 await review(org,actor,"Further assessment required","",null,"No handoff");
 assert.equal((await db.query("select count(*)::int n from public.aviation_regulatory_reviews where organization_id=$1",[org])).rows[0].n,2);
 const latest=(await db.query("select organization_id,decision from public.aviation_regulatory_latest_reviews where organization_id=$1",[org])).rows;
 assert.equal(latest.length,1);assert.equal(latest[0].decision,"Further assessment required");
 await assert.rejects(db.query("update public.aviation_regulatory_reviews set rationale='Changed'"),e=>e.code==="42501");
 await assert.rejects(db.query("delete from public.aviation_regulatory_observations"),e=>e.code==="42501");
 await db.exec("reset role");
 for(const role of ["anon","authenticated"]){
  await db.exec("set role "+role);
  for(const name of ["aviation_regulatory_scan_claim","aviation_regulatory_scan_state","aviation_regulatory_observations","aviation_regulatory_reviews","aviation_regulatory_latest_reviews"])await assert.rejects(db.query("select * from public."+name),e=>e.code==="42501");
  await assert.rejects(claim(),e=>e.code==="42501");
  await assert.rejects(record(first,[a]),e=>e.code==="42501");
  await assert.rejects(review(org,actor),e=>e.code==="42501");
  await db.exec("reset role");
 }
 const before=await rows();
 await db.exec(await readFile(new URL("../supabase/migrations/20261220101533_aviation_global_regulatory_sources.sql",import.meta.url),"utf8"));
 await db.exec("set role service_role");
 assert.deepEqual(await rows(),before,"existing observations preserved");
 const faa=item("https://www.federalregister.gov/documents/2026/12/19/2026-12345/test","d");
 const sixth=await advance();assert.equal(await record(sixth,[faa],null,"faa-register"),1);
 assert.equal((await db.query("select change_kind from public.aviation_regulatory_observations where source_id='faa-register'")).rows[0].change_kind,"baseline");
 await assert.rejects(record(sixth,[faa],null,"untrusted-source"),/check constraint/i);
 const seventh=await advance();assert.equal(await record(seventh,[{...faa,fingerprint:"e".repeat(64)}],null,"faa-register"),1);
 assert.equal((await db.query("select count(*)::int n from public.aviation_regulatory_observations where source_id='faa-register' and change_kind='revised'")).rows[0].n,1);
 await db.exec("reset role");
 for(const role of ["anon","authenticated"]){await db.exec("set role "+role);await assert.rejects(record(seventh,[faa],null,"faa-register"),e=>e.code==="42501");await db.exec("reset role")}
 console.log("PASS expanded source allowlist: preserved history, new source baseline and revision, untrusted source blocked, privileges unchanged");
 console.log("PASS isolated regulatory database: scan lease, stale rejection, baseline/new/revision, duplicates, source failure, retained history, applicable decision constraints, owner write checks, scoped review selection, append-only and denied public access");
}finally{await db.close()}
