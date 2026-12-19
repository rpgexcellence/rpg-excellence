-- Additive schema: apply only after isolated verification and owner approval.
begin;
create table public.aviation_regulatory_alerts(
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 site_id uuid not null references public.organization_sites(id),
 rule_id uuid not null references public.communication_rules(id),
 observation_id uuid not null references public.aviation_regulatory_observations(id),
 person_id uuid not null references public.organization_people(id),
 user_id uuid not null,
 roles text[] not null check(cardinality(roles)>0),
 status text not null default 'pending' check(status in ('pending','sending','accepted','failed','uncertain','suppressed')),
 provider_id text,
 attempted_at timestamptz,
 ack_at timestamptz,
 created_at timestamptz not null default now(),
 unique(organization_id,observation_id,user_id),
 check(status<>'accepted' or provider_id is not null)
);
alter table public.aviation_regulatory_alerts enable row level security;
revoke all on public.aviation_regulatory_alerts from public,anon,authenticated;
grant select,insert on public.aviation_regulatory_alerts to service_role;
grant update(status,provider_id,attempted_at,ack_at) on public.aviation_regulatory_alerts to service_role;
create index aviation_reg_alert_pending on public.aviation_regulatory_alerts(created_at) where status='pending';
create index aviation_reg_alert_user on public.aviation_regulatory_alerts(organization_id,user_id,created_at desc);
create function public.check_aviation_regulatory_alert_scope() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.communication_rules r join public.organization_sites s on s.id=r.site_id and s.organization_id=r.organization_id
 join public.organization_people p on p.organization_id=r.organization_id
 join public.aviation_regulatory_observations o on o.id=new.observation_id
 where r.id=new.rule_id and r.organization_id=new.organization_id and r.site_id=new.site_id
 and r.event_key='regulatory_change' and r.state='active' and r.revision>0
 and s.status='active' and p.id=new.person_id and p.user_id=new.user_id and p.account_status='active'
 and o.change_kind in ('new','revised') and o.observed_at>=r.created_at
 and not exists(select 1 from public.communication_rules later where later.organization_id=r.organization_id and later.site_id=r.site_id and later.event_key=r.event_key and later.state<>'draft' and later.revision>r.revision)
 and (r.settings->'authorities') ? (case when o.source_id like 'easa-%' then 'EASA' when o.source_id like 'ukcaa-%' then 'UK CAA' else '' end)
 and (case when jsonb_typeof(o.tags)='array' and jsonb_array_length(o.tags)>0 then o.tags else '["Unclassified"]'::jsonb end) ?| array(select jsonb_array_elements_text(r.settings->'topics'))
 and exists(select 1 from public.organization_person_authorizations a
   where a.organization_id=p.organization_id and a.person_id=p.id
   and a.function_key in ('aviation_accountable_manager','aviation_safety_manager','aviation_compliance_monitoring_manager')
   and a.status='authorised' and a.authorised_at is not null and a.authorised_by is not null
   and (a.expires_at is null or a.expires_at>=current_date)
   and (coalesce(a.aviation_details->>'effective','')='' or a.aviation_details->>'effective'<=current_date::text)
   and ((a.aviation_details->'site_ids') ? s.id::text
       or (coalesce(a.aviation_details->'site_ids','[]'::jsonb)='[]'::jsonb and (p.site_id is null or p.site_id=s.id)))
 )) then
  raise exception 'Invalid regulatory alert scope';
 end if;
 return new;
end $$;
revoke all on function public.check_aviation_regulatory_alert_scope() from public,anon,authenticated;
grant execute on function public.check_aviation_regulatory_alert_scope() to service_role;
create trigger check_aviation_regulatory_alert_scope before insert on public.aviation_regulatory_alerts
for each row execute function public.check_aviation_regulatory_alert_scope();
create table public.aviation_regulatory_notification_health(
 organization_id uuid primary key references public.organizations(id) on delete cascade,
 last_attempt_at timestamptz not null,
 status text not null check(status in ('running','processed','incomplete')),
 detail text not null default ''
);
alter table public.aviation_regulatory_notification_health enable row level security;
revoke all on public.aviation_regulatory_notification_health from public,anon,authenticated;
grant select,insert,update on public.aviation_regulatory_notification_health to service_role;
commit;
