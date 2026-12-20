-- Scope combined verification + internal approval to a single independent reviewer
-- on exact, latest Studio-linked MOE/POE revisions. General DMS separation remains.
alter table public.company_document_reviews drop constraint if exists company_document_reviews_role_check;
alter table public.company_document_reviews add constraint company_document_reviews_role_check check (role in ('verifier','approver','combined'));
do $migration$
declare src text; before_text text; after_text text;
begin
 select replace(pg_get_functiondef('public.company_document_command(uuid,uuid,text,jsonb)'::regprocedure),chr(13),'') into src;
 if position('Combined review requires one independent person' in src)>0 then return; end if;
 before_text:=$old$    person:=(item->>'person_id')::uuid;role_name:=item->>'role';$old$; after_text:=$new$    person:=(item->>'person_id')::uuid;role_name:=item->>'role';
    if role_name='combined' and (jsonb_array_length(coalesce(p_data->'reviews','[]'::jsonb))<>1 or not exists(select 1 from public.aviation_exposition_draft_snapshots x where x.org=p_org and x.linked_doc=d.id and x.document_number=d.document_number and x.revision=d.revision and x.kind in ('MOE','POE') and not exists(select 1 from public.aviation_exposition_draft_snapshots y where y.org=x.org and y.draft_id=x.draft_id and y.snapshot_no>x.snapshot_no))
      or (select user_id from public.organization_people where id=person)=(select user_id from public.organization_people where id=d.owner_person_id))
      then raise exception 'Combined review requires one independent person and a current Studio-linked MOE or POE draft'; end if;$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$if not exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
      or not exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')$old$; after_text:=$new$if not ((exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
       and exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')) or ((select count(*) from public.company_document_reviews where document_id=d.id)=1 and exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined') and exists(select 1 from public.aviation_exposition_draft_snapshots x where x.org=p_org and x.linked_doc=d.id and x.document_number=d.document_number and x.revision=d.revision and x.kind in ('MOE','POE') and not exists(select 1 from public.aviation_exposition_draft_snapshots y where y.org=x.org and y.draft_id=x.draft_id and y.snapshot_no>x.snapshot_no))))$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$if not exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
    or not exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')$old$; after_text:=$new$if not ((exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
       and exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')) or ((select count(*) from public.company_document_reviews where document_id=d.id)=1 and exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined') and exists(select 1 from public.aviation_exposition_draft_snapshots x where x.org=p_org and x.linked_doc=d.id and x.document_number=d.document_number and x.revision=d.revision and x.kind in ('MOE','POE') and not exists(select 1 from public.aviation_exposition_draft_snapshots y where y.org=x.org and y.draft_id=x.draft_id and y.snapshot_no>x.snapshot_no))))$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$   role_name:=p_data->>'role';
   if not exists$old$; after_text:=$new$   role_name:=p_data->>'role';
   if role_name='combined' and (not ((select count(*) from public.company_document_reviews where document_id=d.id)=1 and exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined') and exists(select 1 from public.aviation_exposition_draft_snapshots x where x.org=p_org and x.linked_doc=d.id and x.document_number=d.document_number and x.revision=d.revision and x.kind in ('MOE','POE') and not exists(select 1 from public.aviation_exposition_draft_snapshots y where y.org=x.org and y.draft_id=x.draft_id and y.snapshot_no>x.snapshot_no))) or (select user_id from public.organization_people where id=d.owner_person_id)=auth.uid())
     then raise exception 'Combined review requires a current linked exposition and an independent assigned user'; end if;
   if role_name='combined' and p_command='confirm' and p_data->>'review_attestation' is distinct from 'yes'
     then raise exception 'Confirm independent competence, verification and internal approval'; end if;
   if not exists$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$if not exists(select 1 from public.company_document_reviews where document_id=d.id and person_id=me and role=role_name and accepted_at is not null)$old$; after_text:=$new$if role_name<>'combined' and not exists(select 1 from public.company_document_reviews where document_id=d.id and person_id=me and role=role_name and accepted_at is not null)$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$comments=p_data->>'comments',decided_at=now(),decided_by=auth.uid() where document_id=d.id and person_id=me and role=role_name;$old$; after_text:=$new$comments=p_data->>'comments',decided_at=now(),decided_by=auth.uid(),accepted_at=case when role_name='combined' then coalesce(accepted_at,now()) else accepted_at end where document_id=d.id and person_id=me and role=role_name;$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$or p.user_id=d.author_user_id or p.id=d.owner_person_id))$old$; after_text:=$new$or p.user_id=d.author_user_id or p.id=d.owner_person_id or (r.role='combined' and p.user_id=(select user_id from public.organization_people where id=d.owner_person_id))))$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$'role',p_data->>'role','file_sha256'$old$; after_text:=$new$'role',p_data->>'role','combined_attestation',case when p_data->>'role'='combined' and p_command='confirm' then p_data->>'review_attestation' else null end,'file_sha256'$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 execute src;
end $migration$;
do $migration$
declare src text; before_text text; after_text text;
begin
 select replace(pg_get_functiondef('public.rpg_check_authored_exposition_release()'::regprocedure),chr(13),'') into src;
 if position($mark$v.role='combined'$mark$ in src)>0 then return; end if;
 before_text:=$old$   or not exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='verifier' and v.decision='confirmed')
   or not exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='approver' and v.decision='confirmed')$old$; after_text:=$new$   or not (
    (exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='verifier' and v.decision='confirmed')
     and exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='approver' and v.decision='confirmed'))
    or ((select count(*) from public.company_document_reviews v where v.document_id=new.id)=1
      and exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='combined' and v.decision='confirmed'))
   )$new$;
 if position(before_text in src)=0 or length(src)-length(replace(src,before_text,''))<>length(before_text) then
  raise exception 'Unexpected existing function definition; combined review migration cancelled';
 end if;
 src:=replace(src,before_text,after_text);
 execute src;
end $migration$;
