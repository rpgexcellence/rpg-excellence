begin;

create table public.commercial_linkedin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  member_id text not null check (member_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  member_name text not null check (char_length(member_name) between 1 and 160),
  access_token text not null,
  expires_at timestamptz not null
);

create table public.commercial_linkedin_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  member_id text not null check (member_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  status text not null check (status in ('pending', 'published', 'unknown')),
  post_urn text check (post_urn ~ '^urn:li:(share|ugcPost):[0-9]{1,30}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, member_id, fingerprint),
  check (status = 'published' or post_urn is null)
);

alter table public.commercial_linkedin_members enable row level security;
alter table public.commercial_linkedin_posts enable row level security;

revoke all on public.commercial_linkedin_members, public.commercial_linkedin_posts from public, anon, authenticated;
grant select, insert, update, delete on public.commercial_linkedin_members, public.commercial_linkedin_posts to service_role;

notify pgrst, 'reload schema';

commit;
