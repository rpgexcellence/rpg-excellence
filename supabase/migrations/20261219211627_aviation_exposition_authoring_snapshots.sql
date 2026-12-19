-- Draft authoring snapshots are separate from approval and DMS release evidence.
create table public.aviation_exposition_draft_snapshots (
 org uuid not null references public.organizations(id) on delete cascade,
 draft_id uuid not null,
 snapshot_no integer not null check (snapshot_no between 1 and 100000),
 authority text not null check (authority in ('UK CAA','EASA')),
 kind text not null check (kind in ('MOE','POE')),
 template_id text not null check (length(template_id) between 1 and 150),
 title text not null check (length(title) between 1 and 160),
 document_number text not null check (length(document_number) between 1 and 60),
 revision text not null check (length(revision) between 1 and 20),
 linked_doc uuid,
 change_summary text not null check (length(change_summary) between 1 and 500),
 payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=350000),
 created_by uuid not null,
 created_at timestamptz not null default statement_timestamp(),
 primary key(org,draft_id,snapshot_no),
 -- Retain the original pointer as historical evidence even if the DMS row is removed.
 check (coalesce(payload->>'authority'=authority,false) and coalesce(payload->>'kind'=kind,false)
    and coalesce(payload->>'templateId'=template_id,false) and coalesce(payload->>'title'=title,false)
    and coalesce(payload->>'number'=document_number,false) and coalesce(payload->>'revision'=revision,false)
    and coalesce(payload->>'change'=change_summary,false) and (payload->>'linkedDoc') is not distinct from linked_doc::text)
);
create index aviation_exposition_draft_snapshot_register on public.aviation_exposition_draft_snapshots(org,created_at desc,draft_id,snapshot_no);
alter table public.aviation_exposition_draft_snapshots enable row level security;
revoke all on public.aviation_exposition_draft_snapshots from public,anon,authenticated,service_role;
grant select,insert on public.aviation_exposition_draft_snapshots to service_role;
comment on table public.aviation_exposition_draft_snapshots is 'Append-only working drafts. No authority registration, DMS release, regulatory approval or signature is implied.';
