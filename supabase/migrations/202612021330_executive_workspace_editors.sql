create table public.executive_workspace_editors (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

alter table public.executive_workspace_editors enable row level security;
revoke all on table public.executive_workspace_editors from public, anon, authenticated;
grant select, insert, delete on table public.executive_workspace_editors to service_role;
