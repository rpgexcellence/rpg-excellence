alter table public.internal_audit_findings add column aviation_grade jsonb;
alter table public.communication_runs alter column incident_id drop not null,
 add column finding_id uuid references public.internal_audit_findings(id) on delete cascade,
 add constraint communication_one_source check(num_nonnulls(incident_id,finding_id)=1),
 add constraint one_alert_per_finding unique(finding_id);

create function public.queue_level_one_finding() returns trigger language plpgsql security invoker set search_path='' as $$
declare route record;
begin
 if new.aviation_grade is null then return new; end if;
 if current_user <> 'service_role' or coalesce(new.aviation_grade->>'level','') not in ('1','2') or not exists(
 select 1 from public.organization_sites where organization_id=new.organization_id and id=(new.aviation_grade->>'site')::uuid and status='active'
 ) then raise exception 'Invalid regulatory scope'; end if;
 if new.aviation_grade->>'level'='1' then
 select id,state into route from public.communication_rules where organization_id=new.organization_id and site_id=(new.aviation_grade->>'site')::uuid and event_key='finding_l1' and state<>'draft' and revision>0 order by revision desc limit 1;
 if found and route.state='active' then
 insert into public.communication_runs(rule_id,finding_id) values(route.id,new.id);
 end if;
 end if;
 return new;
end $$;
revoke all on function public.queue_level_one_finding() from public,anon,authenticated;
create trigger queue_level_one_finding after insert on public.internal_audit_findings for each row when(new.aviation_grade is not null) execute function public.queue_level_one_finding();