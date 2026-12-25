-- Preserve existing findings and apply the assessment gate to new records.
alter table public.hs_workplace_inspection_findings
  add column disposition_required boolean not null default false,
  add column disposition text check (disposition in ('record_only','local_correction','managed_improvement','formal_capa')),
  add column disposition_classification text,
  add column disposition_reason text,
  add column disposition_signals text[] not null default '{}',
  add column cause_evaluation text,
  add column disposition_by_user_id uuid,
  add column disposition_at timestamptz;
alter table public.hs_workplace_inspection_findings alter column disposition_required set default true;

alter table public.hs_workplace_inspection_findings
  add constraint workplace_finding_organization_key unique (organization_id,id);
alter table public.rca_cases
  add column workplace_inspection_finding_id uuid unique,
  add constraint rca_workplace_finding_organization_fkey
    foreign key (organization_id,workplace_inspection_finding_id)
    references public.hs_workplace_inspection_findings(organization_id,id) on delete restrict;
alter table public.rca_cases drop constraint rca_cases_source_type_check;
alter table public.rca_cases add constraint rca_cases_source_type_check
  check (source_type in ('assessment_finding','audit','complaint','incident','defect','supplier','standalone','workplace_inspection'));
alter table public.rca_cases add constraint rca_workplace_inspection_source_check
  check ((source_type = 'workplace_inspection') = (workplace_inspection_finding_id is not null));

create function public.refresh_workplace_finding_progress(p_org uuid, p_inspection uuid, p_actor uuid)
returns text language plpgsql set search_path = '' as $$
declare
  next_status text;
begin
  if exists (select 1 from public.hs_workplace_inspection_findings f
    where f.organization_id=p_org and f.inspection_id=p_inspection and f.status not in ('closed','cancelled')
      and (f.disposition='formal_capa' or f.disposition_required and f.disposition is null))
    or exists (select 1 from public.hs_workplace_inspection_actions a
      where a.organization_id=p_org and a.inspection_id=p_inspection and a.status not in ('closed','cancelled','awaiting_verification')) then
    next_status := 'actions_open';
  elsif exists (select 1 from public.hs_workplace_inspection_actions a
      where a.organization_id=p_org and a.inspection_id=p_inspection and a.status='awaiting_verification') then
    next_status := 'awaiting_verification';
  elsif exists (select 1 from public.hs_workplace_inspection_findings f
      where f.organization_id=p_org and f.inspection_id=p_inspection and f.status not in ('closed','cancelled')) then
    next_status := 'actions_open';
  else
    next_status := 'completed';
  end if;

  update public.hs_workplace_inspections
    set status=next_status, updated_at=clock_timestamp(), updated_by_user_id=p_actor,
        closed_at=case when next_status='completed' then clock_timestamp() end,
        closed_by_user_id=case when next_status='completed' then p_actor end
    where id=p_inspection and organization_id=p_org
      and status in ('actions_open','awaiting_verification','completed')
      and status is distinct from next_status;
  return next_status;
end;
$$;

create function public.assess_workplace_finding(
  p_org uuid, p_inspection uuid, p_finding uuid, p_actor uuid, p_expected_updated_at timestamptz,
  p_classification text, p_signals text[], p_reason text, p_cause text, p_override text,
  p_case_type text, p_owner uuid, p_verifier uuid, p_due date
) returns text language plpgsql set search_path = '' as $$
declare
  inspection public.hs_workplace_inspections;
  finding public.hs_workplace_inspection_findings;
  selected_level text;
  signals text[] := coalesce(p_signals, '{}');
  case_id uuid;
  previous_case_type text;
  finding_closed boolean;
  stamp timestamptz := clock_timestamp();
  retired_actions jsonb;
begin
  select * into strict inspection from public.hs_workplace_inspections
    where id=p_inspection and organization_id=p_org for update;
  select * into strict finding from public.hs_workplace_inspection_findings
    where id=p_finding and inspection_id=p_inspection and organization_id=p_org for update;
  if inspection.status not in ('in_progress','awaiting_review','actions_open','awaiting_verification')
    or finding.status in ('closed','cancelled') then
    raise exception 'Only an active inspection finding can be assessed.';
  end if;
  if finding.updated_at is distinct from p_expected_updated_at then
    raise exception 'This finding changed. Refresh before recording the assessment.';
  end if;
  if p_actor is null or nullif(btrim(p_reason), '') is null then
    raise exception 'Record the reason for the finding assessment.';
  end if;
  if p_classification is null or p_classification not in (
    'positive_practice','improvement_accepted','improvement_declined','isolated_minor','managed_improvement',
    'repeated_minor','significant_nonconformity','systemic_failure','statutory_noncompliance','serious_danger'
  ) then raise exception 'Select a valid finding classification.'; end if;
  if p_override is not null and p_override not in ('managed_improvement','formal_capa') then
    raise exception 'Select a valid management override.';
  end if;
  if not (signals <@ array['statutory_breach','recurrence','multiple_areas','critical_control_failure',
      'systemic_failure','ineffective_action','significant_harm','serious_danger']) then
    raise exception 'Select valid escalation criteria.';
  end if;
  if 'ineffective_action'=any(finding.disposition_signals) then
    signals := array_append(signals,'ineffective_action');
  end if;
  if finding.priority in ('high','critical') then signals := array_append(signals,'high_risk'); end if;
  if finding.finding_type='immediate_danger' or finding.stop_work_applied then
    signals := array_append(signals,'serious_danger');
  end if;
  if p_classification='repeated_minor' then signals := array_append(signals,'recurrence'); end if;
  if p_classification='systemic_failure' then signals := array_append(signals,'systemic_failure'); end if;
  if p_classification='statutory_noncompliance' then signals := array_append(signals,'statutory_breach'); end if;
  if p_classification='serious_danger' then signals := array_append(signals,'serious_danger'); end if;
  select coalesce(array_agg(distinct signal order by signal),'{}') into signals from unnest(signals) as signal;

  if finding.finding_type='positive_practice' and (p_override is not null or cardinality(coalesce(p_signals,'{}'))>0) then
    raise exception 'Record a separate deficiency if the positive observation reveals an escalation trigger.';
  end if;
  selected_level := case
    when p_classification='positive_practice' then 'record_only'
    when cardinality(signals)>0 or p_classification='significant_nonconformity' or p_override='formal_capa' then 'formal_capa'
    when p_classification in ('positive_practice','improvement_declined') then 'record_only'
    when p_classification in ('improvement_accepted','managed_improvement') or p_override='managed_improvement' then 'managed_improvement'
    else 'local_correction'
  end;
  if (finding.finding_type='positive_practice' and p_classification<>'positive_practice')
    or (p_classification='positive_practice' and finding.finding_type<>'positive_practice')
    or (p_classification in ('improvement_accepted','improvement_declined') and finding.finding_type<>'opportunity_for_improvement') then
    raise exception 'The assessment classification must match the recorded finding type.';
  end if;
  if selected_level='managed_improvement' and nullif(btrim(p_cause),'') is null then
    raise exception 'Record a proportionate cause evaluation before assigning Level 2.';
  end if;
  if finding.disposition='formal_capa' and selected_level<>'formal_capa' then
    raise exception 'A formal CAPA cannot be removed by reassessing the finding.';
  end if;

  if selected_level='formal_capa' then
    select id, case_type into case_id, previous_case_type from public.rca_cases
      where workplace_inspection_finding_id=finding.id and organization_id=p_org;
    if case_id is null then
      if p_case_type is null or p_case_type not in ('capa','8d') or p_owner is null
        or p_verifier is null or p_owner=p_verifier or p_due is null
        or not exists (select 1 from public.organization_people o join public.organization_people v
          on v.organization_id=o.organization_id
          where o.organization_id=p_org and o.id=p_owner and v.id=p_verifier
            and o.account_type='system' and v.account_type='system'
            and o.account_status='active' and v.account_status='active' and o.user_id<>v.user_id
            and (p_case_type<>'8d' or v.user_id<>inspection.owner_id)) then
        raise exception 'Select a CAPA method, due date, active owner and independent verifier. For full 8D, the verifier must also be independent of the company owner workspace.';
      end if;
      insert into public.rca_cases
        (owner_id,organization_id,source_type,workplace_inspection_finding_id,title,problem_statement,
         severity,status,method,case_type,capa_current_stage,leader_person_id,accountable_person_id,
         effectiveness_verifier_person_id,target_close_date,administration_location_id)
      values (inspection.owner_id,p_org,'workplace_inspection',finding.id,finding.title,finding.description,
        finding.priority,'draft',case when p_case_type='8d' then '8d' else '3c' end,p_case_type,
        case when p_case_type='capa' then 'correction' end,p_owner,p_owner,p_verifier,p_due,inspection.administration_location_id)
      returning id into case_id;
      insert into public.rca_case_events (case_id,owner_id,event_type,summary,event_data)
        values(case_id,inspection.owner_id,'workplace_finding_escalated',p_reason,
          jsonb_build_object('actor_id',p_actor,'finding_id',finding.id,'reference',finding.finding_reference,'signals',signals));
    elsif p_case_type is not null and p_case_type<>previous_case_type then
      raise exception 'Use the investigation case to review its existing method.';
    end if;
  end if;

  -- Preserve completed corrections. Transfer outstanding work to the CAPA
  -- or withdraw unneeded actions when the authorised disposition is record only.
  if selected_level in ('formal_capa','record_only') then
    with retired as (
      update public.hs_workplace_inspection_actions
        set status='cancelled',updated_at=stamp,updated_by_user_id=p_actor
        where organization_id=p_org and inspection_id=p_inspection and finding_id=finding.id
          and status not in ('closed','cancelled')
        returning id, action_reference
    ) select coalesce(jsonb_agg(to_jsonb(retired)),'[]') into retired_actions from retired;
  end if;
  finding_closed := selected_level='record_only';
  update public.hs_workplace_inspection_findings
    set disposition=selected_level, disposition_classification=p_classification, disposition_reason=btrim(p_reason),
      disposition_signals=signals, cause_evaluation=nullif(btrim(p_cause),''),
      disposition_at=stamp, disposition_by_user_id=p_actor, updated_at=stamp,
      status=case when finding_closed then 'closed'
        when selected_level='formal_capa' then 'assigned' else status end
    where id=finding.id;

  insert into public.hs_workplace_inspection_history
    (organization_id,inspection_id,event_type,actor_user_id,reason,before_values,after_values)
  values(p_org,p_inspection,case when finding_closed then 'finding_closed' else 'finding_assessed' end,p_actor,p_reason,
    jsonb_build_object('disposition',finding.disposition,'finding_status',finding.status),
    jsonb_build_object('finding_id',finding.id,'finding_reference',finding.finding_reference,
      'disposition',selected_level,'finding_status',case when finding_closed then 'closed' when selected_level='formal_capa' then 'assigned' else finding.status end,
      'classification',p_classification,'signals',signals,'management_override',p_override,
      'case_id',case_id,'cause_evaluation',nullif(btrim(p_cause),''),'retired_actions',retired_actions));
  update public.hs_workplace_inspections set updated_at=stamp,updated_by_user_id=p_actor
    where id=p_inspection and organization_id=p_org;
  perform public.refresh_workplace_finding_progress(p_org,p_inspection,p_actor);
  return selected_level;
end;
$$;

create function public.assign_workplace_finding_action() returns trigger
language plpgsql set search_path = '' as $$
declare
  finding public.hs_workplace_inspection_findings;
  inspection_status text;
begin
  select status into strict inspection_status from public.hs_workplace_inspections
    where id=new.inspection_id and organization_id=new.organization_id for update;
  select * into strict finding from public.hs_workplace_inspection_findings
    where id=new.finding_id and inspection_id=new.inspection_id and organization_id=new.organization_id for update;
  if inspection_status <> 'in_progress' or finding.status in ('closed','cancelled')
    or finding.disposition in ('formal_capa','record_only') then
    raise exception 'The finding is not open for a local inspection action.';
  end if;
  update public.hs_workplace_inspection_findings set status='assigned',updated_at=clock_timestamp() where id=finding.id;
  update public.hs_workplace_inspections set updated_at=clock_timestamp(),updated_by_user_id=new.created_by_user_id
    where id=new.inspection_id and organization_id=new.organization_id;
  return new;
end;
$$;

create trigger assign_workplace_finding_action before insert on public.hs_workplace_inspection_actions
for each row execute function public.assign_workplace_finding_action();

create function public.submit_workplace_inspection_action(
  p_org uuid, p_inspection uuid, p_action uuid, p_actor uuid, p_evidence text, p_comment text
) returns void language plpgsql set search_path = '' as $$
declare
  action public.hs_workplace_inspection_actions;
  finding public.hs_workplace_inspection_findings;
  inspection_status text;
  stamp timestamptz := clock_timestamp();
begin
  select status into strict inspection_status from public.hs_workplace_inspections
    where id=p_inspection and organization_id=p_org for update;
  if inspection_status not in ('actions_open','awaiting_verification') then
    raise exception 'The inspection actions are not open for completion.';
  end if;
  select * into strict action from public.hs_workplace_inspection_actions
    where id=p_action and inspection_id=p_inspection and organization_id=p_org for update;
  select * into strict finding from public.hs_workplace_inspection_findings
    where id=action.finding_id and inspection_id=p_inspection and organization_id=p_org for update;
  if finding.disposition in ('record_only','formal_capa') or (finding.disposition_required and finding.disposition is null) then
    raise exception 'Complete the finding assessment or use the linked CAPA workflow.';
  end if;
  if action.status not in ('open','accepted','in_progress','evidence_submitted') or not exists (
    select 1 from public.organization_people o where o.id=action.responsible_person_id
      and o.organization_id=p_org and o.account_status='active' and o.user_id=p_actor
  ) then raise exception 'Only the assigned owner can submit evidence for an open action.'; end if;
  if nullif(btrim(p_evidence),'') is null then raise exception 'Record completion evidence.'; end if;
  update public.hs_workplace_inspection_actions set status='awaiting_verification',
    completion_evidence=p_evidence,completion_comment=nullif(btrim(p_comment),''),
    completed_at=stamp,completed_by_user_id=p_actor,effectiveness_result=null,verification_result='pending',
    verification_comment=null,verified_at=null,verified_by_user_id=null,updated_at=stamp,updated_by_user_id=p_actor
    where id=action.id;
  update public.hs_workplace_inspections set closure_requested_at=stamp,updated_at=stamp,updated_by_user_id=p_actor
    where id=p_inspection and organization_id=p_org;
  perform public.refresh_workplace_finding_progress(p_org,p_inspection,p_actor);
end;
$$;

create function public.verify_workplace_inspection_action(
  p_org uuid, p_inspection uuid, p_action uuid, p_actor uuid, p_result text, p_comment text
) returns text language plpgsql set search_path = '' as $$
declare
  inspection public.hs_workplace_inspections;
  action public.hs_workplace_inspection_actions;
  finding public.hs_workplace_inspection_findings;
  stamp timestamptz := clock_timestamp();
  close_finding boolean;
begin
  select * into strict inspection from public.hs_workplace_inspections
    where id=p_inspection and organization_id=p_org for update;
  if inspection.status not in ('actions_open','awaiting_verification') then
    raise exception 'The inspection actions are not open for verification.';
  end if;
  select * into strict action from public.hs_workplace_inspection_actions
    where id=p_action and inspection_id=p_inspection and organization_id=p_org for update;
  select * into strict finding from public.hs_workplace_inspection_findings
    where id=action.finding_id and inspection_id=p_inspection and organization_id=p_org for update;
  if action.status<>'awaiting_verification' or not exists (
    select 1 from public.organization_people v where v.id=action.verifier_person_id
      and v.organization_id=p_org and v.account_status='active' and v.user_id=p_actor
      and v.id<>action.responsible_person_id and p_actor is distinct from action.completed_by_user_id
  ) then raise exception 'Only the assigned independent verifier can verify submitted evidence.'; end if;
  if p_result is null or p_result not in ('effective','not_effective') or nullif(btrim(p_comment),'') is null then
    raise exception 'Record a valid verification decision and evidence comment.';
  end if;
  if finding.disposition in ('record_only','formal_capa') or (finding.disposition_required and finding.disposition is null) then
    raise exception 'Complete the finding assessment or use the linked CAPA workflow.';
  end if;
  update public.hs_workplace_inspection_actions set
    status=case when p_result='effective' then 'closed' else 'open' end,
    effectiveness_result=p_result,verification_result=p_result,verification_comment=p_comment,
    verified_at=stamp,verified_by_user_id=p_actor,updated_at=stamp,updated_by_user_id=p_actor where id=action.id;
  close_finding := p_result='effective' and not exists (
    select 1 from public.hs_workplace_inspection_actions a
      where a.finding_id=finding.id and a.organization_id=p_org and a.status not in ('closed','cancelled'));
  update public.hs_workplace_inspection_findings set updated_at=stamp,
    status=case when close_finding then 'closed' else 'assigned' end,
    disposition=case when p_result='not_effective' and disposition_required then null else disposition end,
    disposition_signals=case when p_result='not_effective' and disposition_required
      then array(select distinct s from unnest(disposition_signals || array['ineffective_action']) s)
      else disposition_signals end
    where id=finding.id;
  insert into public.hs_workplace_inspection_history
    (organization_id,inspection_id,event_type,actor_user_id,reason,before_values,after_values)
  values(p_org,p_inspection,case when close_finding then 'finding_closed' else 'action_verified' end,p_actor,p_comment,
    jsonb_build_object('finding_status',finding.status,'action_status',action.status),
    jsonb_build_object('finding_id',finding.id,'finding_reference',finding.finding_reference,'action_id',action.id,
      'action_reference',action.action_reference,'result',p_result,
      'finding_status',case when close_finding then 'closed' else 'assigned' end,
      'action_status',case when p_result='effective' then 'closed' else 'open' end));
  return public.refresh_workplace_finding_progress(p_org,p_inspection,p_actor);
end;
$$;

create function public.sync_workplace_capa_decision() returns trigger
language plpgsql set search_path = '' as $$
declare
  linked_case public.rca_cases;
  finding public.hs_workplace_inspection_findings;
  actor uuid;
  next_status text;
begin
  if new.event_type not in ('capa_closed','controlled_close_8d','controlled_reopen') then return new; end if;
  select * into linked_case from public.rca_cases where id=new.case_id and workplace_inspection_finding_id is not null;
  if not found then return new; end if;
  actor := (new.event_data->>'actor_id')::uuid;
  if actor is null then raise exception 'A workplace CAPA decision requires a recorded actor.'; end if;
  select * into strict finding from public.hs_workplace_inspection_findings
    where id=linked_case.workplace_inspection_finding_id and organization_id=linked_case.organization_id;
  perform 1 from public.hs_workplace_inspections where id=finding.inspection_id and organization_id=finding.organization_id for update;
  select * into strict finding from public.hs_workplace_inspection_findings where id=finding.id for update;
  next_status := case when linked_case.status='closed' then 'closed' else 'assigned' end;
  if finding.status=next_status then return new; end if;
  if next_status='closed' and not exists (
    select 1 from public.organization_people verifier
    where verifier.id=linked_case.effectiveness_verifier_person_id
      and verifier.organization_id=linked_case.organization_id
      and verifier.user_id=actor and verifier.account_status='active'
  ) then raise exception 'Only the assigned CAPA effectiveness verifier can close the workplace finding.'; end if;
  update public.hs_workplace_inspection_findings set status=next_status,updated_at=clock_timestamp() where id=finding.id;
  insert into public.hs_workplace_inspection_history
    (organization_id,inspection_id,event_type,actor_user_id,reason,before_values,after_values)
  values(finding.organization_id,finding.inspection_id,
    case when next_status='closed' then 'finding_closed' else 'finding_reopened' end,actor,new.summary,
    jsonb_build_object('finding_status',finding.status),
    jsonb_build_object('finding_id',finding.id,'finding_reference',finding.finding_reference,
      'finding_status',next_status,'case_id',linked_case.id,'case_reference',linked_case.case_reference));
  perform public.refresh_workplace_finding_progress(finding.organization_id,finding.inspection_id,actor);
  return new;
end;
$$;

create trigger sync_workplace_capa_decision after insert on public.rca_case_events
for each row execute function public.sync_workplace_capa_decision();

revoke all on function public.refresh_workplace_finding_progress(uuid,uuid,uuid) from public,anon,authenticated;
revoke all on function public.assess_workplace_finding(uuid,uuid,uuid,uuid,timestamptz,text,text[],text,text,text,text,uuid,uuid,date) from public,anon,authenticated;
revoke all on function public.verify_workplace_inspection_action(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
revoke all on function public.assign_workplace_finding_action() from public,anon,authenticated;
revoke all on function public.submit_workplace_inspection_action(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
revoke all on function public.sync_workplace_capa_decision() from public,anon,authenticated;
grant execute on function public.refresh_workplace_finding_progress(uuid,uuid,uuid) to service_role;
grant execute on function public.assess_workplace_finding(uuid,uuid,uuid,uuid,timestamptz,text,text[],text,text,text,text,uuid,uuid,date) to service_role;
grant execute on function public.verify_workplace_inspection_action(uuid,uuid,uuid,uuid,text,text) to service_role;
grant execute on function public.assign_workplace_finding_action() to service_role;
grant execute on function public.submit_workplace_inspection_action(uuid,uuid,uuid,uuid,text,text) to service_role;
grant execute on function public.sync_workplace_capa_decision() to service_role;
