-- Quick Jira Log V1.50.0 - shared stop signals for Vercel instances.
-- Additive; no existing worklogs, calendars or reminders are changed.
begin;
create table if not exists public.qjl_operation_cancellations(
 owner_hash text not null check(owner_hash ~ '^[a-f0-9]{32}$'),
 request_id text not null check(request_id ~ '^[A-Za-z0-9._:-]{8,120}$'),
 expires_at timestamptz not null default (now()+interval '10 minutes'),
 primary key(owner_hash,request_id)
);
create index if not exists qjl_operation_cancellations_expiry on public.qjl_operation_cancellations(expires_at);
alter table public.qjl_operation_cancellations enable row level security;
revoke all on public.qjl_operation_cancellations from public,anon,authenticated;
create or replace function public.qjl_operation_cancel(p_owner_hash text,p_request_id text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_owner_hash is null or p_owner_hash !~ '^[a-f0-9]{32}$' or p_request_id is null or p_request_id !~ '^[A-Za-z0-9._:-]{8,120}$' then raise exception 'INVALID_OPERATION';end if;
 delete from public.qjl_operation_cancellations where expires_at < now();
 insert into public.qjl_operation_cancellations(owner_hash,request_id,expires_at) values(p_owner_hash,p_request_id,now()+interval '10 minutes') on conflict(owner_hash,request_id) do update set expires_at=excluded.expires_at;
 return true;
end $$;
create or replace function public.qjl_operation_cancelled(p_owner_hash text,p_request_id text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.qjl_operation_cancellations where owner_hash=p_owner_hash and request_id=p_request_id and expires_at>now());
$$;
revoke all on function public.qjl_operation_cancel(text,text),public.qjl_operation_cancelled(text,text) from public,anon,authenticated;
grant execute on function public.qjl_operation_cancel(text,text),public.qjl_operation_cancelled(text,text) to service_role;
commit;
select 'SUCCESS - V1.50.0 shared operation cancellation is ready' as migration_status;
