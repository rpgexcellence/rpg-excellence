create extension if not exists pg_cron;
create extension if not exists pg_net;
create table public.communication_wakes(token uuid primary key default gen_random_uuid(),expires_at timestamptz default now()+interval '2 minutes');
alter table public.communication_wakes enable row level security;
revoke all on public.communication_wakes from public,anon,authenticated;
grant select,delete on public.communication_wakes to service_role;
select cron.schedule('ims-communication-followup','* * * * *',$job$
do $code$
declare ticket uuid;
begin
delete from public.communication_wakes where expires_at<now();
if exists(select 1 from public.communication_runs where next_at<=now() and ack_at is null) then
insert into public.communication_wakes default values returning token into ticket;
perform net.http_post(url:='https://www.rpgexcellence.com/api/communication-followup',body:=jsonb_build_object('ticket',ticket),timeout_milliseconds:=30000);
end if;
end $code$;
$job$);