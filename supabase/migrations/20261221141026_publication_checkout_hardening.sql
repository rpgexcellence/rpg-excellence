-- Dedicated, short-lived, server-only admission state for guest checkout.
create table public.publication_checkout_limits (
  scope_key text primary key check (scope_key ~ '^[0-9a-f]{64}$'),
  hits integer not null check (hits > 0),
  expires_at timestamptz not null
);
create index publication_checkout_limits_expiry_idx on public.publication_checkout_limits (expires_at);
alter table public.publication_checkout_limits enable row level security;
revoke all on public.publication_checkout_limits from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.publication_checkout_limits to service_role;

create table public.publication_checkout_attempts (
  attempt_key text primary key check (attempt_key ~ '^[0-9a-f]{64}$'),
  issued_at timestamptz not null,
  expires_at timestamptz not null
);
create index publication_checkout_attempts_expiry_idx on public.publication_checkout_attempts (expires_at);
alter table public.publication_checkout_attempts enable row level security;
revoke all on public.publication_checkout_attempts from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.publication_checkout_attempts to service_role;

-- Rate limits apply to every accepted/repeated guest request; stable server
-- timestamps enable identical Stripe payloads on network retry. The function
-- uses invoker privileges and is executable only by the server service role.
create function public.rpg_admit_publication_checkout(
  p_ip_key text, p_email_key text, p_attempt_key text
) returns table (allowed boolean, issued_at timestamptz, retry_after integer)
language plpgsql security invoker set search_path = '' as $$
declare
  v_now timestamptz := statement_timestamp();
  v_until timestamptz;
  v_issued timestamptz;
  v_key text;
  v_max integer;
begin
  if p_ip_key is null or p_email_key is null or p_attempt_key is null
      or p_ip_key !~ '^[0-9a-f]{64}$' or p_email_key !~ '^[0-9a-f]{64}$'
      or p_attempt_key !~ '^[0-9a-f]{64}$' or p_ip_key = p_email_key then
    raise exception 'Invalid checkout admission key' using errcode='22023';
  end if;
  -- Scope-specific keys are HMACs with independent domain prefixes. The atomic
  -- upsert prevents concurrent requests from exceeding either ten-minute limit.
  for v_key, v_max in select k, m from (values (p_ip_key,20),(p_email_key,8)) as limits(k,m)
  loop
    v_until := null;
    insert into public.publication_checkout_limits as l (scope_key,hits,expires_at)
      values (v_key,1,v_now+interval '10 minutes')
    on conflict (scope_key) do update set
      hits = case when l.expires_at <= v_now then 1 else l.hits+1 end,
      expires_at = case when l.expires_at <= v_now then v_now+interval '10 minutes' else l.expires_at end
    where l.expires_at <= v_now or l.hits < v_max
    returning l.expires_at into v_until;
    if v_until is null then
      select l.expires_at into v_until from public.publication_checkout_limits l where l.scope_key=v_key;
      return query select false, null::timestamptz, greatest(1,ceil(extract(epoch from (v_until-v_now)))::integer);
      return;
    end if;
  end loop;
  insert into public.publication_checkout_attempts as a (attempt_key,issued_at,expires_at)
    values(p_attempt_key,v_now,v_now+interval '24 hours')
  on conflict (attempt_key) do update set issued_at=a.issued_at
    where a.expires_at > v_now
  returning a.issued_at into v_issued;
  if v_issued is null then
    return query select false, null::timestamptz, 600;
    return;
  end if;
  return query select true, v_issued, 0;
end;
$$;
revoke all on function public.rpg_admit_publication_checkout(text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.rpg_admit_publication_checkout(text,text,text) to service_role;

-- Remove expired HMAC-only state hourly. No names, email addresses, IPs or
-- payment information are stored in either table.
select cron.schedule('rpg-publication-checkout-expiry','13 * * * *',
  'delete from public.publication_checkout_limits where expires_at <= now(); delete from public.publication_checkout_attempts where expires_at <= now();');
