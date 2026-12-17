create schema if not exists rpg_mfa_private;
revoke all on schema rpg_mfa_private from public,anon,authenticated;
grant usage on schema rpg_mfa_private to authenticated;
create table rpg_mfa_private.policy(
 singleton boolean primary key default true check(singleton),
 activated_at timestamptz, grace_days smallint not null default 7 check(grace_days in (0,1,3,7,14))
);
insert into rpg_mfa_private.policy default values;
alter table rpg_mfa_private.policy enable row level security;
revoke all on rpg_mfa_private.policy from public,anon,authenticated,service_role;
create function rpg_mfa_private.state() returns text language sql stable security definer set search_path='' as $$
 select coalesce((select case
 when p.activated_at is null then 'optional'
 when auth.jwt()->>'aal'='aal2' then 'verified'
 when exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified' and f.factor_type='totp') then 'challenge'
 when u.created_at<p.activated_at and now()<p.activated_at+interval '24 hours'*p.grace_days then 'grace'
 else 'enrol' end from rpg_mfa_private.policy p cross join auth.users u where u.id=auth.uid() and u.deleted_at is null),'blocked')
$$;
revoke all on function rpg_mfa_private.state() from public,anon,authenticated;
grant execute on function rpg_mfa_private.state() to authenticated;
create function public.rpg_mfa_state() returns text language sql stable security invoker set search_path='' as $$select rpg_mfa_private.state()$$;
revoke all on function public.rpg_mfa_state() from public,anon,authenticated;
grant execute on function public.rpg_mfa_state() to authenticated;
