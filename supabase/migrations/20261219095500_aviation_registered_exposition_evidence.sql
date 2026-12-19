create table public.aviation_exposition_reviews(
 seq bigint generated always as identity primary key,
 org uuid not null, series uuid not null, doc uuid not null, revision text not null,
 authority text not null check(authority in ('UK CAA','EASA')), author_id uuid not null,
 digest text, evidence jsonb not null, checked_at timestamptz not null default now(),
 ready boolean generated always as (coalesce(
 length(trim(evidence->>'scope'))>0 and length(trim(evidence->>'schedule'))>0 and
 length(trim(evidence->>'am'))>0 and length(trim(evidence->>'counter'))>0 and
 length(trim(evidence->>'mapping'))>0 and length(trim(evidence->>'impact'))>0 and
 length(trim(evidence->>'decision'))>0 and length(trim(evidence->>'effective'))>0 and
 evidence->>'route' in ('Authority approval recorded','Approved procedure applied') and
 evidence->>'confirmed'='yes' and length(digest)>0,false)) stored);
create index aviation_exposition_history on public.aviation_exposition_reviews(org,series,authority,seq desc);
alter table public.aviation_exposition_reviews enable row level security;
revoke all on public.aviation_exposition_reviews from public,anon,authenticated,service_role;
grant select,insert on public.aviation_exposition_reviews to service_role;
grant usage on sequence public.aviation_exposition_reviews_seq_seq to service_role;
create function public.rpg_check_exposition_release() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists (
 select 1 from (select distinct on(authority) * from public.aviation_exposition_reviews
 where org=new.organization_id and series=new.series_id order by authority,(doc=new.id) desc,seq desc) r
 where r.doc is distinct from new.id or r.revision is distinct from new.revision
 or r.digest is distinct from new.file_sha256 or not r.ready
 or new.distribution is distinct from 'company' or new.review_date is null or new.review_date<current_date
 or (r.evidence->>'effective')::date>current_date
 ) then raise exception 'Exposition release held. Review each registered authority, effective date, distribution and review date.'; end if;
 return new;
end;$$;
revoke all on function public.rpg_check_exposition_release() from public,anon,authenticated;
create trigger rpg_exposition_insert before insert on public.company_documents for each row when (new.status='current') execute function public.rpg_check_exposition_release();
create trigger rpg_exposition_release before update of status on public.company_documents
for each row when (new.status='current' and old.status is distinct from 'current') execute function public.rpg_check_exposition_release();