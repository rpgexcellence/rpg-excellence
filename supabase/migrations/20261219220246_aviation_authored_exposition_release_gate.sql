-- Studio-authored MOE/POE: fail closed when the exact manual revision, customer
-- validation, independent DMS decisions and regulator disposition do not match.
-- No change to legacy DMS release paths for documents not linked/matched to studio drafts.
create index if not exists aviation_exposition_snapshots_document_number
 on public.aviation_exposition_draft_snapshots(org,document_number,authority,revision,created_at desc);
create index if not exists aviation_exposition_snapshots_linked_doc
 on public.aviation_exposition_draft_snapshots(org,linked_doc,authority) where linked_doc is not null;

create or replace function public.rpg_check_authored_exposition_release()
returns trigger language plpgsql security definer set search_path='' as $function$
declare
 a text;
 req text[];
 s public.aviation_exposition_draft_snapshots;
 r public.aviation_exposition_reviews;
 g jsonb;
begin
 -- Recognise the immutable DMS number or any current/earlier link to its series.
 if not exists (
  select 1 from public.aviation_exposition_draft_snapshots x
  where x.org=new.organization_id and
   (x.document_number=new.document_number or x.linked_doc=new.id or exists(
    select 1 from public.company_documents d where d.organization_id=new.organization_id and d.series_id=new.series_id and d.id=x.linked_doc
   ))
 ) then return new; end if;
 -- Never silently downgrade a declared dual scope or remove a previously registered authority.
 select array_agg(distinct authority order by authority) into req
 from (
  select x.authority from public.aviation_exposition_draft_snapshots x
   where x.org=new.organization_id and (x.document_number=new.document_number or x.linked_doc=new.id or exists(select 1 from public.company_documents d where d.organization_id=new.organization_id and d.series_id=new.series_id and d.id=x.linked_doc))
  union
  select v.value from public.aviation_exposition_draft_snapshots x
   cross join lateral jsonb_array_elements_text(case when jsonb_typeof(x.payload->'requiredAuthorities')='array' then x.payload->'requiredAuthorities' else '[]'::jsonb end) v(value)
   where x.org=new.organization_id and (x.document_number=new.document_number or x.linked_doc=new.id or exists(select 1 from public.company_documents d where d.organization_id=new.organization_id and d.series_id=new.series_id and d.id=x.linked_doc))
  union
  select authority from public.aviation_exposition_reviews where org=new.organization_id and series=new.series_id
 ) q;
 if coalesce(cardinality(req),0)=0 or new.file_sha256 is null or new.file_sha256 !~ '^[a-fA-F0-9]{64}$' then
   raise exception 'Studio exposition release held: controlled file and approval scope required.';
 end if;
 foreach a in array req loop
  select x.* into s from public.aviation_exposition_draft_snapshots x
  where x.org=new.organization_id and x.authority=a and x.linked_doc=new.id and x.document_number=new.document_number and x.revision=new.revision
  and not exists(select 1 from public.aviation_exposition_draft_snapshots y where y.org=x.org and y.draft_id=x.draft_id and y.snapshot_no>x.snapshot_no)
  order by x.created_at desc,x.draft_id limit 1;
  if not found or s.payload->'validationComplete' is distinct from 'true'::jsonb then
   raise exception 'Studio exposition release held: % requires the latest fully customer-validated linked snapshot.', a;
  end if;
  select * into r from public.aviation_exposition_reviews where org=new.organization_id and series=new.series_id and doc=new.id and authority=a order by seq desc limit 1;
  if not found or r.ready is distinct from true or r.revision is distinct from new.revision or r.digest is distinct from new.file_sha256 then
    raise exception 'Studio exposition release held: % requires current scope, signature and regulator evidence.', a;
  end if;
  g:=r.evidence->'releaseGate';
  if g->>'version' is distinct from '1' or g->>'draftId' is distinct from s.draft_id::text or g->>'snapshotNo' is distinct from s.snapshot_no::text
    or g->>'templateId' is distinct from s.template_id or g->>'baseline' is distinct from r.evidence->'matrix'->>'baseline'
    or g->'approvedFileConfirmed' is distinct from 'true'::jsonb or g->'customerResponsibility' is distinct from 'true'::jsonb
    or nullif(btrim(g->>'submissionRef'),'') is null or nullif(btrim(g->>'independentReviewRef'),'') is null
    or g->>'route' is distinct from r.evidence->>'route'
    or coalesce(g->>'route','') not in ('Authority approval recorded','Approved procedure applied')
    or (new.previous_document_id is null and g->>'route' is distinct from 'Authority approval recorded')
    or coalesce(g->>'signatureOn','') !~ '^\d{4}-\d{2}-\d{2}$'
    or coalesce(g->>'submittedOn','') !~ '^\d{4}-\d{2}-\d{2}$'
    or coalesce(g->>'dispositionOn','') !~ '^\d{4}-\d{2}-\d{2}$'
    or (g->>'signatureOn')::date>(g->>'submittedOn')::date or (g->>'submittedOn')::date>(g->>'dispositionOn')::date
    or (g->>'dispositionOn')::date>current_date or (r.evidence->>'effective')::date<(g->>'dispositionOn')::date
    or (r.evidence->>'effective')::date>current_date then
    raise exception 'Studio exposition release held: % requires complete file-specific submission and authority disposition evidence.',a;
  end if;
  -- Recall/re-review of the very same file also invalidates release evidence.
  if jsonb_typeof(g->'reviewDecisions') is distinct from 'array'
   or not exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='verifier' and v.decision='confirmed')
   or not exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='approver' and v.decision='confirmed')
   or jsonb_array_length(g->'reviewDecisions')<>(select count(*) from public.company_document_reviews v where v.document_id=new.id)
   or exists(select 1 from public.company_document_reviews v where v.document_id=new.id and
    (v.decision is distinct from 'confirmed' or v.decided_at is null or v.accepted_at is null or v.decided_by is null or (v.decided_at at time zone 'UTC')::date>(g->>'signatureOn')::date
     or not exists(select 1 from jsonb_array_elements(g->'reviewDecisions') j where j->>'id'=v.id::text and j->>'role'=v.role and j->>'decidedBy'=v.decided_by::text and (j->>'decidedAt')::timestamptz=v.decided_at)))
   or (select count(distinct decided_by) from public.company_document_reviews v where v.document_id=new.id)<>(select count(*) from public.company_document_reviews v where v.document_id=new.id)
  then raise exception 'Studio exposition release held: % independent review decisions changed. Reconfirm regulator evidence.',a; end if;
 end loop;
 return new;
end;$function$;
revoke all on function public.rpg_check_authored_exposition_release() from public,anon,authenticated,service_role;
comment on function public.rpg_check_authored_exposition_release() is 'Trigger only. Require current validated authoring snapshot and recorded external authority disposition for every declared authority. Not regulatory approval or an independent regulatory compliance determination.';
create trigger rpg_authored_exposition_insert before insert on public.company_documents
 for each row when (new.status='current') execute function public.rpg_check_authored_exposition_release();
create trigger rpg_authored_exposition_release before update of status on public.company_documents
 for each row when (new.status='current' and old.status is distinct from 'current') execute function public.rpg_check_authored_exposition_release();
