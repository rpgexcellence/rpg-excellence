-- Store role requirements only. Appointments remain in the existing personnel register.
create table public.aviation_role_requirements (
 organization_id uuid not null references public.organizations(id) on delete cascade,
 role_key text not null check (role_key like 'aviation_%'),
 applicability text not null check(applicability in ('Review','Applicable','Excluded')),
 requirement text not null default '',
 primary key (organization_id,role_key)
);
alter table public.aviation_role_requirements enable row level security;
revoke all on public.aviation_role_requirements from public, anon, authenticated;
grant select,insert,update on public.aviation_role_requirements to service_role;
alter table public.organization_person_authorizations add column aviation_details jsonb;
create function public.save_aviation_coverage(p_org uuid,p_actor uuid,p_input jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare
 k text; pid uuid:=(p_input->>'person')::uuid; deputy uuid:=(p_input->>'deputy')::uuid;
 previous jsonb; target text:=p_input->>'status';
begin
 if not exists(select from public.organizations where id=p_org and owner_id=p_actor) then raise exception 'Organisation denied'; end if;
 if pid is not null and not exists(select from public.organization_people where id=pid and organization_id=p_org and (account_status='active' or target in ('withdrawn','suspended','expired'))) then raise exception 'Invalid person'; end if;
 if deputy is not null and (pid=deputy or not exists(select from public.organization_people where id=deputy and organization_id=p_org and account_status='active')) then raise exception 'Invalid deputy'; end if;
 for k in select jsonb_array_elements_text(p_input->'keys') loop
  if k !~ '^aviation_[a-z_]+$' then raise exception 'Invalid role'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_org::text||k,0));
  if pid is null then
   select to_jsonb(r) into previous from public.aviation_role_requirements r where organization_id=p_org and role_key=k;
   insert into public.aviation_role_requirements values(p_org,k,p_input->>'applicability',coalesce(p_input->>'requirement',''))
   on conflict(organization_id,role_key) do update set applicability=excluded.applicability,
     requirement=coalesce(p_input->>'requirement',aviation_role_requirements.requirement);
  else
   if not exists(select from public.aviation_role_requirements where organization_id=p_org and role_key=k and applicability='Applicable') and target not in ('withdrawn','suspended','expired') then raise exception 'Review applicability'; end if;
   select to_jsonb(a) into previous from public.organization_person_authorizations a where organization_id=p_org and person_id=pid and function_key=k for update;
   if (previous->>'updated_at')::timestamptz is distinct from (p_input->>'version')::timestamptz then raise exception 'Refresh before saving'; end if;
   insert into public.organization_person_authorizations as auth
    (organization_id,person_id,function_key,status,standards_scope,competence_evidence,authorised_by,authorised_at,expires_at,aviation_details)
    values(p_org,pid,k,target,array(select jsonb_array_elements_text(p_input->'frameworks')),p_input->>'evidence',p_actor,case when target='authorised' then now() end,(p_input->>'expiry')::date,(p_input->'details')||jsonb_build_object('deputy',deputy))
    on conflict(person_id,function_key) do update set status=excluded.status,standards_scope=excluded.standards_scope,
    competence_evidence=excluded.competence_evidence,authorised_by=p_actor,authorised_at=excluded.authorised_at,
    expires_at=excluded.expires_at,aviation_details=excluded.aviation_details,updated_at=now()
    where auth.organization_id=p_org;
   if not found then raise exception 'Invalid organisation'; end if;
  end if;
  insert into public.organization_access_events(organization_id,person_id,actor_id,event_type,event_summary,event_data)
   values(p_org,pid,p_actor,'person_access_updated','Aviation role reviewed: '||k,jsonb_build_object('role',k,'previous_status',previous->>'status','status',target,'previous_applicability',previous->>'applicability','applicability',p_input->>'applicability'));
 end loop;
end $$;
revoke all on function public.save_aviation_coverage(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.save_aviation_coverage(uuid,uuid,jsonb) to service_role;
