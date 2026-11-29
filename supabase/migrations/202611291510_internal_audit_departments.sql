begin;

alter table public.internal_audit_programme_sites
  add column if not exists department_ids uuid[] not null default '{}';

alter table public.internal_audit_fmea_planning_assessments
  add column if not exists department_id uuid
  references public.organization_departments(id) deferrable initially deferred;

create or replace function public.validate_audit_location_departments()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from unnest(new.department_ids) dep(id)
    where not exists (
      select 1
      from public.internal_audit_programmes p
      join public.organization_departments d on d.organization_id = p.organization_id
      where p.id = new.programme_id and d.id = dep.id and d.status = 'active'
        and (d.all_sites or exists (
          select 1 from public.organization_department_sites l
          where l.department_id = d.id and l.site_id = new.organization_site_id
        ))
    )
  ) then
    raise exception 'Select active departments applicable to the audit location' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_audit_location_departments on public.internal_audit_programme_sites;
create trigger validate_audit_location_departments
  before insert or update of department_ids, organization_site_id, programme_id
  on public.internal_audit_programme_sites for each row
  execute function public.validate_audit_location_departments();

create or replace function public.validate_fmea_audit_department()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.department_id is not null and not exists (
    select 1
    from public.internal_audit_programmes p
    join public.organization_departments d on d.organization_id = p.organization_id
    join public.internal_audit_programme_sites s on s.programme_id = p.id and s.owner_id = new.owner_id
    left join public.organization_sites profile on profile.id = s.organization_site_id
    where p.id = new.programme_id and p.owner_id = new.owner_id
      and d.id = new.department_id and d.status = 'active' and s.active
      and (new.site_id is null or s.id = new.site_id)
      and d.id = any(s.department_ids)
      and (s.organization_site_id is null or (profile.status = 'active' and profile.organization_id = p.organization_id))
      and (d.all_sites or exists (
        select 1 from public.organization_department_sites l
        where l.department_id = d.id and l.site_id = s.organization_site_id
      ))
  ) then
    raise exception 'Department is outside the FMEA audit scope' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_fmea_audit_department on public.internal_audit_fmea_planning_assessments;
create trigger validate_fmea_audit_department
  before insert or update of department_id, site_id, programme_id, owner_id
  on public.internal_audit_fmea_planning_assessments for each row
  execute function public.validate_fmea_audit_department();

notify pgrst, 'reload schema';
commit;
