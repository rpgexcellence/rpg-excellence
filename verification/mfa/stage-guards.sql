-- Stage separately after backup and operational checks. Requires the policy migration.
do $$ declare rec record; begin
 if exists(select from pg_db_role_setting where setconfig::text like '%db_pre_request%') then raise exception 'Review existing pre-request hook'; end if;
 for rec in select n.nspname,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where c.relkind in ('r','p') and c.relrowsecurity and (n.nspname='public' or (n.nspname='storage' and c.relname in ('objects','buckets'))) loop
 execute format('create policy rpg_mfa_access on %I.%I as restrictive for all to authenticated using ((select rpg_mfa_private.state()) in (''optional'',''verified'',''grace'')) with check ((select rpg_mfa_private.state()) in (''optional'',''verified'',''grace''))',rec.nspname,rec.relname);
 end loop;
end $$;
create function rpg_mfa_private.before_request() returns void language plpgsql security invoker set search_path='' as $$
begin
 if current_user='authenticated' and coalesce(current_setting('request.path',true),'') <> '/rpc/rpg_mfa_state' and rpg_mfa_private.state() not in ('optional','verified','grace') then
 raise exception 'MFA required' using errcode='42501';
 end if;
end $$;
revoke all on function rpg_mfa_private.before_request() from public,anon;
grant usage on schema rpg_mfa_private to anon,service_role;
grant execute on function rpg_mfa_private.before_request() to authenticated,anon,service_role;
alter role authenticator set pgrst.db_pre_request='rpg_mfa_private.before_request';
notify pgrst,'reload config';