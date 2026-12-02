-- Resolve both the person and each grant in the same company.
create or replace function public.is_organization_people_admin(target_organization uuid)
returns boolean language sql stable security definer set search_path=public
as $$
  select exists(select 1 from public.organizations o where o.id=target_organization and o.owner_id=auth.uid())
  or exists(
    select 1 from public.organization_people p
    join public.organization_person_authorizations a on a.person_id=p.id and a.organization_id=p.organization_id
    join public.organization_person_permissions m on m.person_id=p.id and m.organization_id=p.organization_id
    where p.organization_id=target_organization and p.user_id=auth.uid() and p.account_status='active'
      and a.function_key='company_administrator' and a.status='authorised'
      and (a.expires_at is null or a.expires_at>=current_date)
      and m.module_key='people_access' and m.access_level='admin'
  );
$$;

create or replace function public.has_organization_module_access(target_organization uuid,target_module text,minimum_level text default 'view')
returns boolean language sql stable security definer set search_path=public
as $$
  select public.is_organization_people_admin(target_organization)
  or exists(
    select 1 from public.organization_people p
    join public.organization_person_permissions m on m.person_id=p.id and m.organization_id=p.organization_id
    where p.organization_id=target_organization and p.user_id=auth.uid() and p.account_status='active'
      and m.module_key=target_module
      and array_position(array['none','view','contribute','review','approve','admin'],m.access_level)
          >= array_position(array['none','view','contribute','review','approve','admin'],minimum_level)
  );
$$;
-- Copy the existing access levels once. Subsequent changes to either module
-- are deliberate independent grants, including an explicit "none".
insert into public.organization_person_permissions
  (organization_id, person_id, module_key, access_level, scope_type, scope_values, granted_by)
select permission.organization_id, permission.person_id, target.module_key,
       permission.access_level, permission.scope_type, permission.scope_values, permission.granted_by
from public.organization_person_permissions permission
join public.organization_people person
  on person.id = permission.person_id and person.organization_id = permission.organization_id
join (values ('internal_audit', 'nonconformity'), ('risk_management', 'workplace_inspections'))
  as target(previous_key, module_key) on target.previous_key = permission.module_key
on conflict (person_id, module_key) do nothing;

-- Inspection read policies follow the dedicated grant. Delegated edits use
-- the existing server workflows, which also verify assignment and review gates.
do $migration$
declare
  policy record;
  predicate text;
  checks text;
begin
  for policy in
    select tablename, policyname, cmd, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (tablename like 'hs_inspection_%' or tablename like 'hs_workplace_inspection%')
      and policyname in (
        'workplace_inspection_view', 'workplace_inspection_questions_view', 'wpi_packs_view',
        'workplace_inspection_manage', 'workplace_inspection_questions_manage'
      )
      and (coalesce(qual, '') || coalesce(with_check, '')) like '%''risk_management''%'
  loop
    if policy.cmd = 'SELECT' then
      predicate := replace(policy.qual, quote_literal('risk_management'), quote_literal('workplace_inspections'));
      execute format('alter policy %I on public.%I using (%s)', policy.policyname, policy.tablename, predicate);
    elsif policy.cmd = 'ALL' then
      predicate := regexp_replace(policy.qual,
        'has_organization_module_access\([^,]+, ''risk_management''::text, ''contribute''::text\)', 'false');
      checks := regexp_replace(policy.with_check,
        'has_organization_module_access\([^,]+, ''risk_management''::text, ''contribute''::text\)', 'false');
      if predicate = policy.qual or checks = policy.with_check then
        raise exception 'Unexpected inspection write policy on %', policy.tablename;
      end if;
      execute format('alter policy %I on public.%I using (%s) with check (%s)',
        policy.policyname, policy.tablename, predicate, checks);
    end if;
  end loop;
end
$migration$;

create policy "POWRA site supervisors read their site"
on public.hs_powra_assessments
for select to authenticated
using (
  exists (
    select 1
    from public.organization_people person
    join public.organization_person_permissions permission
      on permission.person_id = person.id and permission.organization_id = person.organization_id
    where person.user_id = (select auth.uid())
      and person.account_status = 'active' and person.account_type = 'system'
      and person.organization_id = hs_powra_assessments.organization_id
      and person.site_id = hs_powra_assessments.administration_location_id
      and permission.module_key = 'powra_supervision'
      and permission.access_level = 'view' and permission.scope_type = 'site'
  )
);
