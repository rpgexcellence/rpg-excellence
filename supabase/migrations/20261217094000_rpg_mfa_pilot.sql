create table public.rpg_mfa_pilot_events (
 id uuid primary key default gen_random_uuid(),
 actor uuid not null,
 kind text not null check (kind in ('draft','request','cancel','enrolled','verified','removed')),
 days smallint, reason text,
 created_at timestamptz not null default clock_timestamp(),
 check (kind <> 'draft' or (days is not null and days in (0,1,3,7,14) and reason is not null and length(reason) between 1 and 300))
);
create index on public.rpg_mfa_pilot_events(actor,created_at desc);
alter table public.rpg_mfa_pilot_events enable row level security;
revoke all on public.rpg_mfa_pilot_events from public,anon,authenticated,service_role;
grant select,insert on public.rpg_mfa_pilot_events to service_role;