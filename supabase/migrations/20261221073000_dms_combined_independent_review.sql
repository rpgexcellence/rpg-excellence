-- Generalise the existing single combined independent verification/approval
-- assignment to every DMS document. No grants, RLS, historic review rows,
-- or aviation evidence triggers are changed.
do $migration$
declare src text; link_check text; before_text text; after_text text;
begin
 select replace(pg_get_functiondef('public.company_document_command(uuid,uuid,text,jsonb)'::regprocedure),chr(13),'') into src;
 if position('Assign one independent combined reviewer or distinct verifier and approver' in src)>0 then return; end if;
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
