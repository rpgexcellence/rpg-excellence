alter table public.hs_moc_changes add column if not exists source_document_review_id uuid references public.company_document_events(id);
create unique index if not exists hs_moc_document_review_once on public.hs_moc_changes(source_document_review_id) where source_document_review_id is not null;

create or replace function public.record_document_periodic_review(p_org uuid,p_id uuid,p_expected timestamptz,p_event uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 d public.company_documents;
 outcome text:=p_data->>'outcome';
 reason text:=btrim(p_data->>'reason');
 target uuid:=p_id;
 next_date date;
 today date:=(now() at time zone 'UTC')::date;
 months text:=p_data->>'months';
begin
 select * into d from public.company_documents where id=p_id and organization_id=p_org for update;
 if not found or d.status<>'current' or auth.uid() is null
 or coalesce(public.company_document_access_level(p_org),'none') in ('none','view')
 or not coalesce(public.can_read_company_document(p_id),false)
 or not exists(select 1 from public.organization_people p where p.organization_id=p_org and p.user_id=auth.uid()
 and p.account_status='active' and p.account_type='system' and
 (d.author_user_id=auth.uid() or d.owner_person_id=p.id or public.company_document_controller(p_org)))
 then raise exception 'Authorised access to the current document is required'; end if;
 if d.updated_at is distinct from p_expected or p_expected is null then raise exception 'Document changed. Reload before reviewing.'; end if;
 if outcome is null or outcome not in ('no_change','revision','moc','withdraw','follow_up') or coalesce(reason,'')='' or length(reason)>4000 then raise exception 'Select an outcome and record the review findings'; end if;
 if outcome in ('no_change','follow_up') then
   if outcome='no_change' and months in ('3','6','12','24','36') then
     next_date:=(today+make_interval(months=>months::integer))::date;
   else next_date:=(p_data->>'date')::date; end if;
   if next_date is null or not isfinite(next_date) or next_date<=today then raise exception 'Choose a future review date'; end if;
   if outcome='follow_up' and d.owner_person_id is null then raise exception 'A document owner is required';end if;
   update public.company_documents set review_date=next_date,updated_at=clock_timestamp() where id=p_id;
 else
   if outcome='revision' then
     if exists(select 1 from public.company_documents where organization_id=p_org and series_id=d.series_id and (status in ('draft','approved','in_review') or lower(revision)=lower(trim(p_data->>'revision')))) then raise exception 'Check existing revisions for a duplicate or active draft';end if;
     target:=public.company_document_command(p_org,p_id,'revise',jsonb_build_object('revision',p_data->>'revision','change_reason',reason,'change_impact',p_data->>'impact'));
   elsif outcome='withdraw' then
     if p_data->>'confirm' is distinct from 'yes' then raise exception 'Confirm withdrawal';end if;
     perform public.company_document_command(p_org,p_id,'withdraw',jsonb_build_object('comments',reason));
   end if;
   update public.company_documents set updated_at=clock_timestamp() where id=p_id;
 end if;
 insert into public.company_document_events(id,document_id,organization_id,actor_user_id,event_type,details)
 values(p_event,p_id,p_org,auth.uid(),'periodic_review',jsonb_build_object('reason',reason,'outcome',outcome,'revision',d.revision,'previous_date',d.review_date,'next_date',next_date,'draft',case when outcome='revision' then target end,'file_sha256',d.file_sha256,'evidence',left(p_data->>'evidence',180),'assignee',case when outcome='follow_up' then d.owner_person_id end));
 return target;
end;
$$;
revoke all on function public.record_document_periodic_review(uuid,uuid,timestamptz,uuid,jsonb) from public,anon;
grant execute on function public.record_document_periodic_review(uuid,uuid,timestamptz,uuid,jsonb) to authenticated;
