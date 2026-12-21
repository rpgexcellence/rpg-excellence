-- Fixed official-source routing: preserve existing alerts and tenant access.
begin;
create or replace function public.check_aviation_regulatory_alert_scope() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.communication_rules r
 join public.organization_sites s on s.id=r.site_id and s.organization_id=r.organization_id
 join public.organization_people p on p.organization_id=r.organization_id
 join public.aviation_regulatory_observations o on o.id=new.observation_id
 join (values
    ('easa-decisions','EASA','Agency decision',array['legislation','guidance']),
    ('easa-npa','EASA','Consultation / proposal',array['proposal']),
    ('easa-ear','EASA','Consolidated guidance / rules',array['legislation','guidance']),
    ('ukcaa-skywise','UK CAA','Alert / publication notice',array['guidance','proposal','airworthiness','transition']),
    ('ukcaa-ors9','UK CAA','CAA decision',array['legislation','guidance']),
    ('faa-register','FAA','Federal Register notice',array['legislation','proposal','airworthiness','guidance','transition']),
    ('tcca-alerts','TCCA','Safety alert',array['airworthiness']),
    ('casa-consultations','CASA','Consultation / proposal',array['proposal']),
    ('caas-airworthiness','CAAS','Regulatory guidance',array['legislation','guidance','airworthiness']),
    ('icao-announcements','ICAO','Standards announcement',array['standards','proposal','transition']),
    ('uk-maa-index','UK MAA','Military regulatory publication',array['legislation','guidance','proposal'])
 ) as src(source_id,authority,default_kind,levels) on src.source_id=o.source_id
 cross join lateral (select coalesce(nullif(o.publication_kind,''),src.default_kind) kind) k
 cross join lateral (select case
   when k.kind ~* 'propos|consultation' then array['proposal']
   when k.kind ~* 'airworthiness directive|safety alert|airworthiness notice|airworthiness publication' then array['airworthiness',case when k.kind ~* 'rule' then 'legislation' else 'guidance' end]
   when k.kind ~* 'standards announcement' then array['standards','transition']
   when k.kind ~* 'federal register rule' then array['legislation']
   when k.kind ~* 'federal register notice' then array['guidance','transition']
   when k.kind ~* 'regulatory requirement|military regulatory amendment' then array['legislation']
   when k.kind ~* 'advisory circular|regulatory guidance' then array['guidance']
   else src.levels end detected) c
 where r.id=new.rule_id and r.organization_id=new.organization_id and r.site_id=new.site_id
 and r.event_key='regulatory_change' and r.state='active' and r.revision>0
 and s.status='active' and p.id=new.person_id and p.user_id=new.user_id and p.account_status='active'
 and o.change_kind in ('new','revised') and o.observed_at>=r.created_at
 and not exists(select 1 from public.communication_rules later where later.organization_id=r.organization_id and later.site_id=r.site_id and later.event_key=r.event_key and later.state<>'draft' and later.revision>r.revision)
 and jsonb_typeof(r.settings->'authorities')='array' and (r.settings->'authorities') ? src.authority
 and (
   (not (r.settings ? 'coverageByAuthority') and src.authority in ('EASA','UK CAA'))
   or (jsonb_typeof(r.settings->'coverageByAuthority'->src.authority)='array' and (r.settings->'coverageByAuthority'->src.authority) ?| c.detected)
 )
 and jsonb_typeof(r.settings->'topics')='array'
 and (case when jsonb_typeof(o.tags)='array' then case when jsonb_array_length(o.tags)>0 then o.tags else '["Unclassified"]'::jsonb end else '["Unclassified"]'::jsonb end) ?| array(select jsonb_array_elements_text(case when jsonb_typeof(r.settings->'topics')='array' then r.settings->'topics' else '[]'::jsonb end))
 and cardinality(new.roles)>0
 and not exists(select 1 from unnest(new.roles) as claimed(label)
   where not exists(select 1 from public.organization_person_authorizations a
    where a.organization_id=p.organization_id and a.person_id=p.id
    and claimed.label=case a.function_key when 'aviation_accountable_manager' then 'Accountable Manager' when 'aviation_safety_manager' then 'Safety Manager' when 'aviation_compliance_monitoring_manager' then 'Compliance Monitoring Manager' end
    and a.status='authorised' and a.authorised_at is not null and a.authorised_by is not null
    and (a.expires_at is null or a.expires_at>=current_date)
    and (coalesce(a.aviation_details->>'effective','')='' or a.aviation_details->>'effective'<=current_date::text)
    and ((a.aviation_details->'site_ids') ? s.id::text
        or (coalesce(a.aviation_details->'site_ids','[]'::jsonb)='[]'::jsonb and (p.site_id is null or p.site_id=s.id)))
   ))
 ) then
  raise exception 'Invalid regulatory alert scope';
 end if;
 return new;
end $$;
revoke all on function public.check_aviation_regulatory_alert_scope() from public,anon,authenticated;
grant execute on function public.check_aviation_regulatory_alert_scope() to service_role;
-- Evidence is required for every future decision, including not applicable.
-- NOT VALID preserves any historical legacy records; the UI flags missing evidence.
alter table public.aviation_regulatory_reviews add constraint aviation_regulatory_review_evidence_check
 check(length(btrim(linked_reference)) between 1 and 160 and length(btrim(rationale)) between 10 and 2000 and length(owner_name)<=160 and handoff in ('Audit programme','Exposition / document control','Management of change','Approvals & capability','Training & authorisations','Safety management','Supplier assurance','No handoff') and (decision<>'Applicable — action required' or length(btrim(owner_name))>0)) not valid;
commit;
