import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
const db=new PGlite();
const org="10000000-0000-0000-0000-000000000001",other="10000000-0000-0000-0000-000000000002",owner="20000000-0000-0000-0000-000000000001",staff="20000000-0000-0000-0000-000000000002",pid="30000000-0000-0000-0000-000000000001",site="40000000-0000-0000-0000-000000000001",site2="40000000-0000-0000-0000-000000000002";
try{
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create table public.organizations(id uuid primary key,owner_id uuid not null);
 create table public.organization_people(id uuid primary key,user_id uuid,organization_id uuid,account_type text,account_status text);
 create table public.organization_person_permissions(person_id uuid,organization_id uuid,module_key text,access_level text,scope_type text,scope_values jsonb);
 create table public.organization_person_authorizations(person_id uuid,organization_id uuid,function_key text,status text,authorised_at timestamptz,authorised_by uuid,expires_at date,aviation_details jsonb,standards_scope text[]);
 create table public.organization_sites(id uuid,organization_id uuid,status text);
 grant select on public.organizations,public.organization_people,public.organization_person_permissions,public.organization_person_authorizations,public.organization_sites to service_role;`);
 const execute=(s,params=[])=>db.query(s,params);
 await execute("insert into organizations values($1,$2),($3,$4)",[org,owner,other,staff]);
 await execute("insert into organization_people values($1,$2,$3,'system','active')",[pid,staff,org]);
 await execute("insert into organization_sites values($1,$2,'active'),($3,$2,'active')",[site,org,site2]);
 await execute("insert into organization_person_permissions values($1,$2,'aerospace_hub','review','organisation','[]'),($1,$2,'internal_audit','review','organisation','[]'),($1,$2,'people_access','admin','organisation','[]')",[pid,org]);
 await execute("insert into organization_person_authorizations values($1,$2,'aviation_compliance_monitoring_manager','authorised',now(),$3,current_date+30,$4,'{UK CAA}'),($1,$2,'company_administrator','authorised',now(),$3,current_date+30,'{}','{}')",[pid,org,owner,JSON.stringify({effective:"2020-01-01",acceptance:"Accepted",site_ids:[site,site2]})]);
 await db.exec(await readFile(new URL("../docs/aviation-regulatory-monitoring/delegated-write-access.sql",import.meta.url),"utf8"));
 const check=async(o=org,a=staff,action="regulatory_review")=>{await db.exec("set role service_role");try{return (await execute("select public.aviation_delegated_write_allowed($1,$2,$3) as ok",[o,a,action])).rows[0].ok}finally{await db.exec("reset role")}};
 assert.equal(await check(),true);assert.equal(await check(org,owner),true);assert.equal(await check(other,owner),false);assert.equal(await check(org,staff,"coverage_admin"),false);
 await db.exec("update organization_person_permissions set access_level='admin' where module_key='aerospace_hub'");assert.equal(await check(org,staff,"coverage_admin"),true);
 await db.exec("update organization_person_permissions set scope_type='site' where module_key='internal_audit'");assert.equal(await check(),false);
 await db.exec("update organization_person_permissions set scope_type='organisation' where module_key='internal_audit'; update organization_person_authorizations set aviation_details=aviation_details-'site_ids' where function_key like 'aviation_%'");assert.equal(await check(),false);
 await db.exec("update organization_people set account_status='suspended'");assert.equal(await check(org,staff,"coverage_admin"),false);
 for(const role of ["anon","authenticated"]){await db.exec("set role "+role);await assert.rejects(execute("select public.aviation_delegated_write_allowed($1,$2,'coverage_admin')",[org,staff]),e=>e.code==="42501");await assert.rejects(execute("select public.save_aviation_coverage($1,$2,'{}')",[org,staff]),e=>e.code==="42501");await db.exec("reset role")}
 console.log("PASS delegated aviation SQL guard: explicit levels, active company membership, whole-site appointment, cross-company rejection, suspension, and service-only execution");
}finally{await db.close()}
