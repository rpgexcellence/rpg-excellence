-- Service-only guard for two existing controlled aviation write paths.
-- Owner behaviour is unchanged. Staff authority is bound to the active company person,
-- explicit organisation-wide Hub and operational grants, and the existing appointment rules.
create or replace function public.aviation_delegated_write_allowed(p_org uuid,p_actor uuid,p_action text)
returns boolean language sql stable set search_path to '' as $$
 select case when p_action not in ('regulatory_review','coverage_admin') then false
 when exists(select 1 from public.organizations o where o.id=p_org and o.owner_id=p_actor) then true
 else exists(
  select 1 from public.organization_people p
  join public.organization_person_permissions hub on hub.person_id=p.id and hub.organization_id=p.organization_id and hub.module_key='aerospace_hub'
  join public.organization_person_permissions op on op.person_id=p.id and op.organization_id=p.organization_id
  where p.user_id=p_actor and p.organization_id=p_org and p.account_type='system' and p.account_status='active'
    and hub.scope_type='organisation' and hub.scope_values='[]'::jsonb
    and op.scope_type='organisation' and op.scope_values='[]'::jsonb
    and (
     (p_action='regulatory_review' and hub.access_level in ('review','approve','admin') and op.module_key='internal_audit' and op.access_level in ('review','approve','admin')
      and exists(select 1 from public.organization_sites s where s.organization_id=p_org and s.status='active')
      and exists(select 1 from public.organization_person_authorizations a where a.person_id=p.id and a.organization_id=p_org
        and a.function_key in ('aviation_accountable_manager','aviation_safety_manager','aviation_compliance_monitoring_manager')
        and a.status='authorised' and a.authorised_at is not null and a.authorised_by is not null
        and (a.expires_at is null or a.expires_at>=current_date)
        and (a.aviation_details->>'effective') ~ '^\d{4}-\d{2}-\d{2}$'
        and a.aviation_details->>'effective'<=current_date::text
        and a.aviation_details->>'acceptance' in ('Accepted','Not required')
        and cardinality(a.standards_scope)>0
        and not exists(select 1 from public.organization_sites s where s.organization_id=p_org and s.status='active'
          and not coalesce((a.aviation_details->'site_ids') ? s.id::text,false))))
     or
     (p_action='coverage_admin' and hub.access_level='admin' and op.module_key='people_access' and op.access_level='admin'
      and exists(select 1 from public.organization_person_authorizations a where a.person_id=p.id and a.organization_id=p_org and a.function_key='company_administrator' and a.status='authorised' and a.authorised_by is not null and a.authorised_at is not null and (a.expires_at is null or a.expires_at>=current_date)))
    )
 ) end;
$$;
revoke all on function public.aviation_delegated_write_allowed(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.aviation_delegated_write_allowed(uuid,uuid,text) to service_role;
CREATE OR REPLACE FUNCTION public.record_aviation_regulatory_review(p_org uuid, p_actor uuid, p_observation uuid, p_decision text, p_rationale text, p_handoff text, p_owner text, p_target date, p_reference text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare saved uuid;
begin
 if not public.aviation_delegated_write_allowed(p_org,p_actor,'regulatory_review') then
  raise exception 'Organisation access denied';
 end if;
 insert into public.aviation_regulatory_reviews(organization_id,observation_id,reviewer_id,decision,rationale,handoff,owner_name,internal_target,linked_reference)
 values(p_org,p_observation,p_actor,p_decision,p_rationale,p_handoff,p_owner,p_target,p_reference)
 returning id into saved;
 return saved;
end $function$;

CREATE OR REPLACE FUNCTION public.save_aviation_coverage(p_org uuid, p_actor uuid, p_input jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 k text; pid uuid:=(p_input->>'person')::uuid; deputy uuid:=(p_input->>'deputy')::uuid;
 previous jsonb; target text:=p_input->>'status';
begin
 if not public.aviation_delegated_write_allowed(p_org,p_actor,'coverage_admin') then raise exception 'Organisation denied'; end if;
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
end $function$;

revoke all on function public.record_aviation_regulatory_review(uuid,uuid,uuid,text,text,text,text,date,text) from public,anon,authenticated;
grant execute on function public.record_aviation_regulatory_review(uuid,uuid,uuid,text,text,text,text,date,text) to service_role;
revoke all on function public.save_aviation_coverage(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.save_aviation_coverage(uuid,uuid,jsonb) to service_role;
