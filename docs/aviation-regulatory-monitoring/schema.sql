-- Proposed migration; validate in an isolated Supabase environment before applying.
-- Service-role-only tables; user access through the administrator pilot server gate.
begin;
create table public.aviation_regulatory_scan_claim (
 singleton boolean primary key default true check(singleton),
 claimed_at timestamptz not null,
 origin text not null check(origin in ('scheduled','administrator')),
 actor_id uuid,
 check((origin='scheduled' and actor_id is null) or (origin='administrator' and actor_id is not null))
);
alter table public.aviation_regulatory_scan_claim enable row level security;
revoke all on public.aviation_regulatory_scan_claim from public,anon,authenticated;
grant select,insert,update on public.aviation_regulatory_scan_claim to service_role;
-- A single database lease prevents overlapping jobs and repeated manual requests.
create function public.claim_aviation_regulatory_scan(p_origin text,p_actor uuid)
returns timestamptz language sql security invoker set search_path='' as $$
 insert into public.aviation_regulatory_scan_claim(singleton,claimed_at,origin,actor_id)
 values(true,clock_timestamp(),p_origin,p_actor)
 on conflict(singleton) do update set claimed_at=excluded.claimed_at,origin=excluded.origin,actor_id=excluded.actor_id
 where public.aviation_regulatory_scan_claim.claimed_at<=excluded.claimed_at-interval '5 minutes'
 returning claimed_at
$$;
revoke all on function public.claim_aviation_regulatory_scan(text,uuid) from public,anon,authenticated;
grant execute on function public.claim_aviation_regulatory_scan(text,uuid) to service_role;

create table public.aviation_regulatory_scan_state (
 source_id text primary key check(source_id in ('easa-decisions','easa-npa','easa-ear','ukcaa-skywise','ukcaa-ors9')),
 last_attempt_at timestamptz, last_success_at timestamptz,
 status text not null default 'pending' check(status in ('pending','ok','error')),
 error text, last_count integer,
 seen jsonb not null default '{}'::jsonb
);
create table public.aviation_regulatory_observations (
 id uuid primary key default gen_random_uuid(),
 source_id text not null references public.aviation_regulatory_scan_state(source_id),
 publication_url text not null, title text not null, excerpt text not null,
 publication_date_text text, publication_kind text not null, tags jsonb not null,
 fingerprint text not null, previous_fingerprint text,
 change_kind text not null check(change_kind in ('baseline','new','revised')),
 observed_at timestamptz not null
);
create index on public.aviation_regulatory_observations(observed_at desc,id);
create table public.aviation_regulatory_reviews (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 observation_id uuid not null references public.aviation_regulatory_observations(id),
 reviewer_id uuid not null,
 decision text not null check(decision in ('Applicable — action required','Not applicable','Further assessment required','Monitor proposal')),
 rationale text not null check(length(rationale) between 10 and 2000),
 handoff text not null, owner_name text not null, internal_target date,
 linked_reference text not null, reviewed_at timestamptz not null default now(),
 check(decision <> 'Applicable — action required' or (length(owner_name)>0 and internal_target is not null and handoff <> 'No handoff'))
);
create index on public.aviation_regulatory_reviews(organization_id,observation_id,reviewed_at desc,id);
create view public.aviation_regulatory_latest_reviews with (security_invoker=true) as
 select distinct on (organization_id,observation_id) *
 from public.aviation_regulatory_reviews order by organization_id,observation_id,reviewed_at desc,id desc;
revoke all on public.aviation_regulatory_latest_reviews from public,anon,authenticated;
grant select on public.aviation_regulatory_latest_reviews to service_role;
alter table public.aviation_regulatory_scan_state enable row level security;
alter table public.aviation_regulatory_observations enable row level security;
alter table public.aviation_regulatory_reviews enable row level security;
revoke all on public.aviation_regulatory_scan_state,public.aviation_regulatory_observations,public.aviation_regulatory_reviews from public,anon,authenticated;
grant select,insert,update on public.aviation_regulatory_scan_state to service_role;
grant select,insert on public.aviation_regulatory_observations,public.aviation_regulatory_reviews to service_role;

-- Serialize each source, retain immutable observations and never interpret a missing
-- first-page entry as withdrawal. Reject older overlapping scans.
create function public.record_aviation_regulatory_scan(p_source text,p_started timestamptz,p_items jsonb,p_error text)
returns integer language plpgsql security invoker set search_path='' as $$
declare
 state public.aviation_regulatory_scan_state%rowtype;
 item jsonb; previous text; kind text; known jsonb; added integer:=0;
begin
 if not exists(select from public.aviation_regulatory_scan_claim where singleton and claimed_at=p_started) then
  raise exception 'Scan lease expired or absent';
 end if;
 insert into public.aviation_regulatory_scan_state(source_id) values(p_source) on conflict do nothing;
 select * into state from public.aviation_regulatory_scan_state where source_id=p_source for update;
 if state.last_attempt_at is not null and p_started<=state.last_attempt_at then return 0; end if;
 if p_error is not null then
  update public.aviation_regulatory_scan_state set last_attempt_at=p_started,status='error',error=left(p_error,250) where source_id=p_source;
  return 0;
 end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 100 then
  raise exception 'Invalid observation payload';
 end if;
 known:=state.seen;
 for item in select jsonb_array_elements(p_items) loop
  if coalesce(item->>'url','')='' or coalesce(item->>'fingerprint','') !~ '^[0-9a-f]{64}$' then raise exception 'Invalid publication'; end if;
  previous:=known->>(item->>'url');
  if previous is distinct from item->>'fingerprint' then
   kind:=case when state.last_success_at is null then 'baseline' when previous is null then 'new' else 'revised' end;
   insert into public.aviation_regulatory_observations(source_id,publication_url,title,excerpt,publication_date_text,publication_kind,tags,fingerprint,previous_fingerprint,change_kind,observed_at)
   values(p_source,item->>'url',item->>'title',item->>'excerpt',item->>'published',item->>'kind',item->'tags',item->>'fingerprint',previous,kind,p_started);
   known:=jsonb_set(known,array[item->>'url'],to_jsonb(item->>'fingerprint'),true);
   added:=added+1;
  end if;
 end loop;
 update public.aviation_regulatory_scan_state set last_attempt_at=p_started,last_success_at=p_started,status='ok',error=null,last_count=jsonb_array_length(p_items),seen=known where source_id=p_source;
 return added;
end $$;
revoke all on function public.record_aviation_regulatory_scan(text,timestamptz,jsonb,text) from public,anon,authenticated;
grant execute on function public.record_aviation_regulatory_scan(text,timestamptz,jsonb,text) to service_role;
-- Defense in depth: enforce the organization-owner relationship at write time as
-- well as in the server-side pilot gate. An applicable decision must have a handoff.
create function public.record_aviation_regulatory_review(p_org uuid,p_actor uuid,p_observation uuid,p_decision text,p_rationale text,p_handoff text,p_owner text,p_target date,p_reference text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare saved uuid;
begin
 if not exists(select from public.organizations where id=p_org and owner_id=p_actor) then
  raise exception 'Organisation access denied';
 end if;
 insert into public.aviation_regulatory_reviews(organization_id,observation_id,reviewer_id,decision,rationale,handoff,owner_name,internal_target,linked_reference)
 values(p_org,p_observation,p_actor,p_decision,p_rationale,p_handoff,p_owner,p_target,p_reference)
 returning id into saved;
 return saved;
end $$;
revoke all on function public.record_aviation_regulatory_review(uuid,uuid,uuid,text,text,text,text,date,text) from public,anon,authenticated;
grant execute on function public.record_aviation_regulatory_review(uuid,uuid,uuid,text,text,text,text,date,text) to service_role;
commit;
