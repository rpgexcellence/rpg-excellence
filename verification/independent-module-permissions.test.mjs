import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const migrations = new URL("../supabase/migrations/", import.meta.url);
const readMigration = name => readFile(new URL(name, migrations), "utf8");
const company = "10000000-0000-0000-0000-000000000001";
const otherCompany = "10000000-0000-0000-0000-000000000002";
const site = "20000000-0000-0000-0000-000000000001";
const otherSite = "20000000-0000-0000-0000-000000000002";
const staff = "30000000-0000-0000-0000-000000000001";
const auditOnly = "30000000-0000-0000-0000-000000000002";
const surveyor = "30000000-0000-0000-0000-000000000003";
const companyOwner = "30000000-0000-0000-0000-000000000004";

try {
  await db.exec(`
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    create table public.organizations (id uuid primary key, owner_id uuid not null references auth.users);
    alter table public.organizations enable row level security;
    create policy org_owner on public.organizations for select to authenticated using (owner_id = auth.uid());
    grant select on public.organizations to authenticated;
  `);
  await db.exec(await readMigration("20260923_people_roles_access.sql"));
  await db.exec(`
    grant select on public.organization_people, public.organization_person_permissions to authenticated;
    alter table public.organization_people add site_id uuid;
    create table public.hs_powra_assessments (
      id integer primary key, owner_id uuid not null, organization_id uuid, administration_location_id uuid
    );
    alter table public.hs_powra_assessments enable row level security;
    grant select, update on public.hs_powra_assessments to authenticated;
    create policy owner_access on public.hs_powra_assessments
      for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
    create table public.hs_workplace_inspections (id integer primary key, organization_id uuid);
    alter table public.hs_workplace_inspections enable row level security;
    grant select, update on public.hs_workplace_inspections to authenticated;
    create policy workplace_inspection_view on public.hs_workplace_inspections for select to authenticated
      using (has_organization_module_access(organization_id, 'risk_management', 'view'));
    create policy workplace_inspection_manage on public.hs_workplace_inspections for all to authenticated
      using (has_organization_module_access(organization_id, 'risk_management', 'contribute'))
      with check (has_organization_module_access(organization_id, 'risk_management', 'contribute'));
    insert into auth.users values ('${staff}'), ('${auditOnly}'), ('${surveyor}'), ('${companyOwner}');
    insert into public.organizations values ('${company}', '${companyOwner}'), ('${otherCompany}', '${companyOwner}');
    insert into public.organization_people
      (id, organization_id, user_id, first_name, last_name, email, account_type, account_status, site_id, created_by)
    select id, '${company}', id, 'Test', 'Person', id::text || '@example.test',
      'system', 'active', '${site}', '${companyOwner}'
    from auth.users where id <> '${companyOwner}';
    insert into public.organization_person_permissions
      (organization_id, person_id, module_key, access_level, scope_type, granted_by)
    values ('${company}', '${staff}', 'risk_management', 'contribute', 'organisation', '${companyOwner}'),
           ('${company}', '${auditOnly}', 'internal_audit', 'view', 'organisation', '${companyOwner}'),
           ('${company}', '${surveyor}', 'powra_supervision', 'view', 'site', '${companyOwner}');
    insert into public.hs_workplace_inspections values (1, '${company}'), (2, '${otherCompany}');
    insert into public.hs_powra_assessments values
      (1, '${staff}', '${company}', '${site}'),
      (2, '${staff}', '${company}', '${otherSite}'),
      (3, '${staff}', '${otherCompany}', '${site}'),
      (4, '${surveyor}', '${company}', '${otherSite}'),
      (5, '${staff}', '${company}', null);
  `);
  await db.exec(await readMigration("20261202134151_independent_module_permissions.sql"));
  const signIn = async user => {
    await db.exec("reset role; set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
  };
  const ids = async table => (await db.query("select id from " + table + " order by id")).rows.map(row => row.id);
  const permission = async key =>
    (await db.query("select has_organization_module_access($1, $2, 'view') granted", [company, key])).rows[0].granted;

  await signIn(staff);
  assert.equal(await permission("workplace_inspections"), true);
  assert.equal(await permission("nonconformity"), false);
  assert.deepEqual(await ids("hs_workplace_inspections"), [1]);
  assert.deepEqual(await ids("hs_powra_assessments"), [1, 2, 3, 5]);
  assert.equal((await db.query("update hs_workplace_inspections set id = 9 where id = 1 returning id")).rows.length, 0);

  await signIn(auditOnly);
  assert.equal(await permission("nonconformity"), true);
  assert.equal(await permission("workplace_inspections"), false);
  assert.deepEqual(await ids("hs_workplace_inspections"), []);

  await db.exec(`reset role; update organization_person_permissions set access_level = 'none'
    where person_id = '${staff}' and module_key = 'workplace_inspections';
    update organization_person_permissions set access_level = 'none'
    where person_id = '${auditOnly}' and module_key = 'internal_audit';`);
  await signIn(staff);
  assert.equal(await permission("risk_management"), true);
  assert.deepEqual(await ids("hs_workplace_inspections"), []);
  await signIn(auditOnly);
  assert.equal(await permission("internal_audit"), false);
  assert.equal(await permission("nonconformity"), true);

  await signIn(surveyor);
  assert.deepEqual(await ids("hs_powra_assessments"), [1, 4]);
  assert.equal((await db.query("update hs_powra_assessments set id = 9 where id = 1 returning id")).rows.length, 0);
  assert.equal((await db.query("update hs_powra_assessments set id = 6 where id = 4 returning id")).rows[0].id, 6);
  await db.exec(`reset role; update organization_people set account_status = 'suspended' where id = '${surveyor}';`);
  await signIn(surveyor);
  assert.deepEqual(await ids("hs_powra_assessments"), [6]);

  console.log("PASS independent grants, retained access, controlled inspection writes, and site-scoped read-only POWRA supervision");
} finally {
  await db.close();
}
