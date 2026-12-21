-- Generalise the existing single combined independent verification/approval
-- assignment to every DMS document. No grants, RLS, historic review rows,
-- or authority evidence requirements are removed.
do $migration$
declare src text; link_check text; before_text text; after_text text;
begin
 select replace(pg_get_functiondef('public.company_document_command(uuid,uuid,text,jsonb)'::regprocedure),chr(13),'') into src;
 if position('Assign one independent combined reviewer or distinct verifier and approver' in src)>0 or position('All required independent decisions must confirm before additional approval' in src)>0 then return; end if;
 if position('Combined review requires one independent person and a current Studio-linked MOE or POE draft' in src)=0 then
   raise exception 'Expected aviation combined-review migration is not installed';
 end if;
 link_check:=$link$exists(select 1 from public.aviation_exposition_draft_snapshots x where x.org=p_org and x.linked_doc=d.id and x.document_number=d.document_number and x.revision=d.revision and x.kind in ('MOE','POE') and not exists(select 1 from public.aviation_exposition_draft_snapshots y where y.org=x.org and y.draft_id=x.draft_id and y.snapshot_no>x.snapshot_no))$link$;
 before_text:=' or not '||link_check;
 if length(src)-length(replace(src,before_text,''))<>length(before_text) then raise exception 'Unexpected combined assignment guard'; end if;
 src:=replace(src,before_text,'');
 before_text:=' and '||link_check;
 if length(src)-length(replace(src,before_text,''))<>3*length(before_text) then raise exception 'Unexpected combined submit, review or release guard'; end if;
 src:=replace(src,before_text,'');
 src:=replace(src,'Combined review requires one independent person and a current Studio-linked MOE or POE draft','Combined review requires one independent person, independent of the document author and owner');
 src:=replace(src,'Combined review requires a current linked exposition and an independent assigned user','Combined review requires one independent assigned user');
 src:=replace(src,'Assign at least one independent verifier and one approver','Assign one independent combined reviewer or distinct verifier and approver');

 -- A combined decision must still be recorded against an exact controlled
 -- file. Legacy files with no digest must be uploaded while still a draft.
 before_text:=$old$   if d.distribution='selected' and not exists(select 1 from public.company_document_recipients where document_id=d.id)$old$;
 after_text:=$new$   if exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined') and (d.file_sha256 is null or d.file_sha256 !~ '^[a-fA-F0-9]{64}$') then
     raise exception 'Upload a controlled file with a valid digest before combined review';
   end if;
   if d.distribution='selected' and not exists(select 1 from public.company_document_recipients where document_id=d.id)$new$;
 if length(src)-length(replace(src,before_text,''))<>length(before_text) then raise exception 'Unexpected submit definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$   if role_name='combined' and p_command='confirm' and p_data->>'review_attestation' is distinct from 'yes'$old$;
 after_text:=$new$   if role_name='combined' and p_command='confirm' and (d.file_sha256 is null or d.file_sha256 !~ '^[a-fA-F0-9]{64}$') then
     raise exception 'Combined approval requires the controlled file digest';
   end if;
   if role_name='combined' and p_command='confirm' and p_data->>'review_attestation' is distinct from 'yes'$new$;
 if length(src)-length(replace(src,before_text,''))<>length(before_text) then raise exception 'Unexpected decision definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$   if d.distribution='company' then
    insert into public.company_document_recipients(document_id,person_id)
     select d.id,p.id from public.organization_people p$old$;
 -- Keep the release-specific exact-file assurance separate from acknowledge.
 after_text:=$new$   if exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined') and (d.file_sha256 is null or d.file_sha256 !~ '^[a-fA-F0-9]{64}$') then
     raise exception 'Combined approval requires the controlled file digest';
   end if;
   if d.distribution='company' then
    insert into public.company_document_recipients(document_id,person_id)
     select d.id,p.id from public.organization_people p$new$;
 if length(src)-length(replace(src,before_text,''))<>length(before_text) then raise exception 'Unexpected release definition'; end if;
 src:=replace(src,before_text,after_text);
 execute src;
end $migration$;

-- Allow more than one independent combined reviewer and optional additional
-- approvals explicitly marked as non-independent. The author or owner may
-- only approve in that supplementary role; it cannot satisfy independence.
alter table public.company_document_reviews drop constraint if exists company_document_reviews_role_check;
alter table public.company_document_reviews add constraint company_document_reviews_role_check check (role in ('verifier','approver','combined','additional_approver'));
do $migration$
declare src text; before_text text; after_text text;
begin
 select replace(pg_get_functiondef('public.company_document_command(uuid,uuid,text,jsonb)'::regprocedure),chr(13),'') into src;
 if position('All required independent decisions must confirm before additional approval' in src)>0 then return; end if;
 before_text:=$old$    if role_name='combined' and (jsonb_array_length(coalesce(p_data->'reviews','[]'::jsonb))<>1
      or (select user_id from public.organization_people where id=person)=(select user_id from public.organization_people where id=d.owner_person_id))
      then raise exception 'Combined review requires one independent person, independent of the document author and owner'; end if;$old$; after_text:=$new$    if role_name='combined' and exists(select 1 from jsonb_array_elements(coalesce(p_data->'reviews','[]'::jsonb)) j where j->>'role' in ('verifier','approver'))
      then raise exception 'Choose the combined independent route or distinct verifier and approver roles, not both'; end if;$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$and p.account_type='system' and p.user_id is not null and p.user_id<>d.author_user_id and p.id<>d.owner_person_id)$old$; after_text:=$new$and p.account_type='system' and p.user_id is not null and (role_name='additional_approver' or (p.user_id<>d.author_user_id and p.id<>d.owner_person_id and p.user_id is distinct from (select user_id from public.organization_people where id=d.owner_person_id))))$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$((exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
       and exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')) or ((select count(*) from public.company_document_reviews where document_id=d.id)=1 and exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined')))$old$; after_text:=$new$((exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined')
       and not exists(select 1 from public.company_document_reviews where document_id=d.id and role in ('verifier','approver')))
       or (exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
       and exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')
       and not exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined')))$new$;
 if length(src)-length(replace(src,before_text,''))<>2*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$Assign one independent combined reviewer or distinct verifier and approver$old$; after_text:=$new$Assign at least one independent combined reviewer or distinct independent verifier and approver$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$   if role_name='combined' and (not ((select count(*) from public.company_document_reviews where document_id=d.id)=1 and exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined')) or (select user_id from public.organization_people where id=d.owner_person_id)=auth.uid())
     then raise exception 'Combined review requires one independent assigned user'; end if;$old$; after_text:=$new$   if not ((exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined')
       and not exists(select 1 from public.company_document_reviews where document_id=d.id and role in ('verifier','approver')))
       or (exists(select 1 from public.company_document_reviews where document_id=d.id and role='verifier')
       and exists(select 1 from public.company_document_reviews where document_id=d.id and role='approver')
       and not exists(select 1 from public.company_document_reviews where document_id=d.id and role='combined'))) then raise exception 'An independent approval is required in addition to any author or owner approval'; end if;
   if role_name='additional_approver' and p_command='confirm' and exists(select 1 from public.company_document_reviews where document_id=d.id and role<>'additional_approver' and decision is distinct from 'confirmed')
     then raise exception 'All required independent decisions must confirm before additional approval'; end if;$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$or d.author_user_id=auth.uid() or d.owner_person_id=me then raise exception 'Only the assigned independent person may record this decision'; end if;$old$; after_text:=$new$or (role_name<>'additional_approver' and (d.author_user_id=auth.uid() or d.owner_person_id=me or (select user_id from public.organization_people where id=d.owner_person_id)=auth.uid())) then raise exception 'Only the assigned person may record this decision; independent roles cannot be performed by the author or owner'; end if;$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$if role_name<>'combined' and not exists$old$; after_text:=$new$if role_name not in ('combined','additional_approver') and not exists$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$accepted_at=case when role_name='combined' then coalesce(accepted_at,now()) else accepted_at end$old$; after_text:=$new$accepted_at=case when role_name in ('combined','additional_approver') then coalesce(accepted_at,now()) else accepted_at end$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$or p.user_id=d.author_user_id or p.id=d.owner_person_id or (r.role='combined' and p.user_id=(select user_id from public.organization_people where id=d.owner_person_id))))$old$; after_text:=$new$or (r.role<>'additional_approver' and (p.user_id=d.author_user_id or p.id=d.owner_person_id or p.user_id=(select user_id from public.organization_people where id=d.owner_person_id)))))$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$where document_id=d.id and role='combined') and (d.file_sha256 is null$old$; after_text:=$new$where document_id=d.id and role in ('combined','additional_approver')) and (d.file_sha256 is null$new$;
 if length(src)-length(replace(src,before_text,''))<>2*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$if role_name='combined' and p_command='confirm' and (d.file_sha256 is null$old$; after_text:=$new$if role_name in ('combined','additional_approver') and p_command='confirm' and (d.file_sha256 is null$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$All independent review assignments must remain valid and confirmed$old$; after_text:=$new$All independent and additional approval assignments must remain valid and confirmed$new$;
 if length(src)-length(replace(src,before_text,''))<>1*length(before_text) then raise exception 'Unexpected DMS multi-approver function definition'; end if;
 src:=replace(src,before_text,after_text);
 before_text:=$old$   update public.company_documents set status='in_review',updated_at=now() where id=d.id;$old$;
 after_text:=$new$   update public.company_document_reviews set accepted_at=null,decision=null,comments=null,decided_at=null,decided_by=null where document_id=d.id;
   update public.company_documents set status='in_review',updated_at=now() where id=d.id;$new$;
 if length(src)-length(replace(src,before_text,''))<>length(before_text) then raise exception 'Unexpected submission definition'; end if;
 src:=replace(src,before_text,after_text);
 execute src;
end $migration$;

do $migration$
declare src text; before_text text; after_text text;
begin
 select replace(pg_get_functiondef('public.rpg_check_authored_exposition_release()'::regprocedure),chr(13),'') into src;
 if position($mark$v.role<>'additional_approver'$mark$ in src)>0 then return; end if;
 before_text:=$old$   or not (
    (exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='verifier' and v.decision='confirmed')
     and exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='approver' and v.decision='confirmed'))
    or ((select count(*) from public.company_document_reviews v where v.document_id=new.id)=1
      and exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='combined' and v.decision='confirmed'))
   )$old$; after_text:=$new$   or not (
    (exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='verifier' and v.decision='confirmed')
     and exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='approver' and v.decision='confirmed')
     and not exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='combined'))
    or (exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role='combined' and v.decision='confirmed')
     and not exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role in ('verifier','approver')))
   )
   or exists(select 1 from public.company_document_reviews v where v.document_id=new.id and v.role<>'additional_approver'
      and (v.decided_by=new.author_user_id or v.decided_by=(select user_id from public.organization_people where id=new.owner_person_id)))$new$;
 if length(src)-length(replace(src,before_text,''))<>length(before_text) then raise exception 'Unexpected aviation multi-approver release definition'; end if;
 src:=replace(src,before_text,after_text);
 execute src;
end $migration$;
