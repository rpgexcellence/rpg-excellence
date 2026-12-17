begin;
update rpg_mfa_private.policy set activated_at=null;
alter role authenticator reset pgrst.db_pre_request;
do $$declare r record;begin
for r in select * from pg_policies where policyname='rpg_mfa_access' and schemaname in ('storage','public') loop
execute format('drop policy rpg_mfa_access on %I.%I',r.schemaname,r.tablename);
end loop;end $$;
drop function if exists rpg_mfa_private.before_request();
notify pgrst,'reload config';
commit;