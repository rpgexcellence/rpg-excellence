begin;

alter table public.internal_audit_programme_sites
  add column if not exists organization_site_id uuid
  references public.organization_sites(id) deferrable initially deferred;

create unique index if not exists internal_audit_programme_site_profile_unique
  on public.internal_audit_programme_sites (programme_id, organization_site_id)
  where organization_site_id is not null;

create or replace function public.validate_audit_programme_site_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_site_id is null then
    return new;
  end if;

  if not exists (
    select 1
    from public.internal_audit_programmes p
    join public.organization_sites s on s.organization_id = p.organization_id
    where p.id = new.programme_id and s.id = new.organization_site_id
  ) then
    raise exception 'Site Profile must belong to the audit programme organisation' using errcode = '23514';
  end if;

  if tg_op = 'INSERT' or new.organization_site_id is distinct from old.organization_site_id then
    if not exists (
      select 1 from public.organization_sites
      where id = new.organization_site_id and status = 'active'
    ) then
      raise exception 'New audit site links require an active Site Profile' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists audit_programme_site_profile_check on public.internal_audit_programme_sites;
create trigger audit_programme_site_profile_check
  before insert or update of programme_id, organization_site_id
  on public.internal_audit_programme_sites
  for each row execute function public.validate_audit_programme_site_profile();

notify pgrst, 'reload schema';
commit;
