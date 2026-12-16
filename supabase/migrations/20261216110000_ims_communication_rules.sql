create table public.communication_rules(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id),site_id uuid not null references public.organization_sites(id),event_key text not null,revision int not null,settings jsonb not null,reason text not null,actor uuid not null,created_at timestamptz default now(),state text not null check(state in ('draft','active','paused')), unique(organization_id,site_id,event_key,revision));
create table public.communication_runs(
 id uuid primary key default gen_random_uuid(),rule_id uuid not null references public.communication_rules(id),incident_id uuid not null references public.incident_reports(id) on delete cascade,stage int default 1,next_at timestamptz default now(),ack_by uuid,ack_at timestamptz,unique(rule_id,incident_id));
create table public.communication_receipts(
 run_id uuid references public.communication_runs(id) on delete cascade,stage int,person_id uuid references public.organization_people(id),user_id uuid,roles text[],accepted boolean default false,provider_id text,created_at timestamptz default now(),primary key(run_id,stage,person_id));
alter table public.communication_rules enable row level security;
alter table public.communication_runs enable row level security;
alter table public.communication_receipts enable row level security;
revoke all on public.communication_rules,public.communication_runs,public.communication_receipts from anon,authenticated,public;
grant select,insert on public.communication_rules to service_role;
grant select,insert,update on public.communication_runs,public.communication_receipts to service_role;
create index communication_due on public.communication_runs(next_at) where ack_at is null;
create function public.communication_eligible(p_user uuid,p_org uuid,p_case uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare r public.incident_reports%rowtype;
begin
 select * into strict r from public.incident_reports where id=p_case and organization_id=p_org;
 return coalesce(public.incident_actor(p_user,p_org,r)->>'level' in ('admin','review','approve','contribute','view'),false);
exception when others then return false;
end $$;
revoke all on function public.communication_eligible(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.communication_eligible(uuid,uuid,uuid) to service_role;