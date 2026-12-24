-- The server resolves the selected company and approver before invoking this service-only RPC.
-- Keep the workflow triggers enabled so the database still enforces independent CAPA closure.
create or replace function public.complete_capa_effectiveness_review(
  p_case_id uuid,
  p_organization_id uuid,
  p_owner_id uuid,
  p_actor_id uuid,
  p_expected_updated_at timestamptz,
  p_intent text,
  p_decision text,
  p_narrative text,
  p_evidence_reference text,
  p_method text,
  p_monitoring_period text,
  p_closure_summary text,
  p_due_date date
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  capa public.rca_cases;
  review public.rca_capa_stages;
  reviewer_person_id uuid;
  decision_at timestamptz := clock_timestamp();
  review_details jsonb;
  request_identity jsonb;
  linked_finding_id uuid;
begin
  select * into capa
  from public.rca_cases
  where id = p_case_id and organization_id = p_organization_id
    and owner_id = p_owner_id and case_type = 'capa'
  for update;
  if not found then
    raise exception 'CAPA case is unavailable in the authorised company';
  end if;

  if p_actor_id is null or p_expected_updated_at is null
      or coalesce(p_intent, '') not in ('save', 'complete')
      or (p_intent = 'complete' and coalesce(p_decision, '') not in ('effective', 'ineffective'))
      or (p_decision is not null and p_decision not in ('effective', 'ineffective')) then
    raise exception 'Record the reviewer, case version and effectiveness decision';
  end if;

  select id into reviewer_person_id
  from public.organization_people
  where organization_id = capa.organization_id and user_id = p_actor_id
    and account_type = 'system' and account_status = 'active'
  order by created_at, id limit 1;
  if reviewer_person_id is null and p_actor_id <> capa.owner_id then
    raise exception 'The verifier needs active access to this company';
  end if;

  request_identity := jsonb_build_object('actor_id', p_actor_id, 'decision', p_decision,
                                         'case_version', p_expected_updated_at);
  if p_intent = 'complete' and (p_decision = 'effective' and capa.status = 'closed'
        or p_decision = 'ineffective' and capa.capa_current_stage = 'corrective_action')
     and exists (
       select 1 from public.rca_case_events
       where case_id = capa.id and owner_id = capa.owner_id and discipline = 4
         and event_type in ('capa_closed', 'capa_effectiveness_rejected')
         and event_data @> request_identity
     ) then
    return;
  end if;

  if capa.updated_at is distinct from p_expected_updated_at
     or capa.capa_current_stage is distinct from 'effectiveness_review'
     or capa.closed_at is not null or capa.status in ('closed', 'cancelled', 'on_hold') then
    raise exception 'The case has changed. Refresh it before recording the decision';
  end if;

  if p_intent = 'complete' and (nullif(btrim(p_narrative), '') is null or nullif(btrim(p_evidence_reference), '') is null
     or nullif(btrim(p_method), '') is null or nullif(btrim(p_monitoring_period), '') is null) then
    raise exception 'Record the conclusion, evidence, verification method and monitoring period';
  end if;
  if p_intent = 'complete' and p_decision = 'effective' and nullif(btrim(p_closure_summary), '') is null then
    raise exception 'Enter a closure summary before verifying and closing this case';
  end if;

  if (select count(*) from public.rca_capa_stages
      where case_id = capa.id and owner_id = capa.owner_id and stage_order < 4
        and completed_at is not null and completed_by is not null) <> 3 then
    raise exception 'Complete all preceding CAPA stages before verification';
  end if;
  if exists (select 1 from public.rca_capa_stages
             where case_id = capa.id and stage_order < 4 and completed_by = p_actor_id) then
    raise exception 'An implementer cannot perform their own final CAPA review';
  end if;

  select * into review from public.rca_capa_stages
  where case_id = capa.id and owner_id = capa.owner_id and stage = 'effectiveness_review'
  for update;
  if not found then
    raise exception 'The effectiveness review stage could not be found';
  end if;

  review_details := jsonb_build_object('method', btrim(p_method), 'monitoring_period', btrim(p_monitoring_period));
  if p_intent = 'save' then
    update public.rca_capa_stages
       set narrative = btrim(p_narrative), evidence_reference = btrim(p_evidence_reference),
           due_date = p_due_date, decision = null, completed_at = null, completed_by = null,
           review_data = review_details || jsonb_build_object(
             'draft_decision', p_decision, 'closure_summary', btrim(p_closure_summary)
           ), updated_at = decision_at
     where id = review.id;
    -- The revision trigger records the draft change. Preserve its outstanding review status.
    update public.rca_cases set status = capa.status, capa_current_stage = 'effectiveness_review'
     where id = capa.id;
    return;
  end if;

  update public.rca_capa_stages
     set narrative = btrim(p_narrative), evidence_reference = btrim(p_evidence_reference),
         due_date = p_due_date, decision = p_decision, review_data = review_details,
         completed_at = decision_at, completed_by = p_actor_id, updated_at = decision_at
   where id = review.id;

  if p_decision = 'effective' then
    update public.rca_cases
       set status = 'closed', capa_current_stage = 'closed', closed_at = decision_at,
           closure_summary = btrim(p_closure_summary)
     where id = capa.id;

    if capa.assessment_finding_id is not null then
      update public.assessment_findings
         set status = 'closed', closure_approved_by_person_id = reviewer_person_id,
             closure_approved_at = decision_at, updated_at = decision_at
       where id = capa.assessment_finding_id and assessment_id = capa.assessment_id
         and owner_id = capa.owner_id and linked_rca_case_id = capa.id
         and status in ('open', 'action_in_progress', 'verification')
         and exists (select 1 from public.assessments a where a.id = capa.assessment_id
                       and a.owner_id = capa.owner_id and a.organization_id = capa.organization_id)
       returning id into linked_finding_id;
      if linked_finding_id is null then
        raise exception 'The linked assessment finding could not be closed. No review changes were saved';
      end if;
    end if;
  else
    -- Reset even when the verifier resubmits identical results after reworking the action.
    update public.rca_capa_stages set completed_at = null, completed_by = null
     where case_id = capa.id and owner_id = capa.owner_id and stage_order >= 3
       and completed_at is not null;
    update public.rca_cases set status = 'active', capa_current_stage = 'corrective_action'
     where id = capa.id;
  end if;

  insert into public.rca_case_events (case_id, owner_id, event_type, discipline, summary, event_data)
  values (
    capa.id, capa.owner_id,
    case when p_decision = 'effective' then 'capa_closed' else 'capa_effectiveness_rejected' end,
    4,
    case when p_decision = 'effective' then 'CAPA independently verified effective and closed'
         else 'CAPA independently verified ineffective and returned to corrective action' end,
    request_identity || jsonb_build_object('stage', 'effectiveness_review', 'review_data', review_details,
      'evidence_reference', btrim(p_evidence_reference), 'conclusion', btrim(p_narrative),
      'closure_summary', btrim(p_closure_summary), 'assessment_finding_id', linked_finding_id)
  );
end;
$$;

revoke all on function public.complete_capa_effectiveness_review(
  uuid, uuid, uuid, uuid, timestamptz, text, text, text, text, text, text, text, date
) from public, anon, authenticated;

grant execute on function public.complete_capa_effectiveness_review(
  uuid, uuid, uuid, uuid, timestamptz, text, text, text, text, text, text, text, date
) to service_role;
