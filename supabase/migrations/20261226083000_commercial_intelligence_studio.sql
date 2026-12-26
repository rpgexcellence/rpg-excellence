-- Isolated, additive simulation-only state. Access through the MFA-checked server route.
create table if not exists public.commercial_intelligence_studio (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null check(revision > 0),
 state jsonb not null check(jsonb_typeof(state)='object' and octet_length(state::text)<=2097152),
 updated_at timestamptz not null default now()
);
alter table public.commercial_intelligence_studio enable row level security;
revoke all on table public.commercial_intelligence_studio from public, anon, authenticated, service_role;
grant select, insert, update on table public.commercial_intelligence_studio to service_role;
-- No client policies: access through service role with user id from verified authentication only.
