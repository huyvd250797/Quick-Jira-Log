-- Quick Jira Log V1.42.0: run once before enabling PUSH_REMINDERS_ENABLED.
-- Additive migration. No Jira passwords, session cookies or tokens are stored here.
create table if not exists public.qjl_push_devices (
 endpoint_hash text primary key check (endpoint_hash ~ '^[a-f0-9]{64}$'),
 owner_id text not null, subscription jsonb not null, active boolean not null default true,
 created_at timestamptz not null default now(), enabled_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), last_test_at timestamptz
);
create index if not exists qjl_push_devices_owner on public.qjl_push_devices(owner_id);
create table if not exists public.qjl_push_deliveries (
 id uuid primary key default gen_random_uuid(), endpoint_hash text not null references public.qjl_push_devices(endpoint_hash),
 owner_id text not null, campaign text not null, month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
 kind text not null check(kind in ('monthly','test')), payload jsonb not null,
 status text not null default 'pending' check(status in ('pending','leased','accepted','failed','expired','cancelled')),
 attempts integer not null default 0, next_attempt_at timestamptz not null default now(),
 expires_at timestamptz not null, lease_token uuid, lease_until timestamptz,
 last_error text, created_at timestamptz not null default now(), accepted_at timestamptz,
 unique(endpoint_hash,campaign)
);
create index if not exists qjl_push_deliveries_due on public.qjl_push_deliveries(status,next_attempt_at);
alter table public.qjl_push_devices enable row level security;
alter table public.qjl_push_deliveries enable row level security;
revoke all on public.qjl_push_devices,public.qjl_push_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.qjl_push_devices,public.qjl_push_deliveries to service_role;

create or replace function public.qjl_push_register(p_owner text,p_hash text,p_subscription jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.qjl_push_devices;
begin
 if length(p_owner)<1 or length(p_owner)>200 or length(p_subscription::text)>8192 then raise exception 'INVALID_DEVICE'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_owner,0));
 if not exists(select 1 from public.qjl_push_devices where endpoint_hash=p_hash and owner_id=p_owner and active)
 and (select count(*) from public.qjl_push_devices where owner_id=p_owner and active)>=20 then raise exception 'DEVICE_LIMIT'; end if;
 insert into public.qjl_push_devices as current(endpoint_hash,owner_id,subscription)
 values(p_hash,p_owner,p_subscription)
 on conflict(endpoint_hash) do update set
 enabled_at=case when current.active and current.owner_id=excluded.owner_id then current.enabled_at else now() end,
 owner_id=excluded.owner_id,subscription=excluded.subscription,active=true,updated_at=now()
 returning * into d;
 update public.qjl_push_deliveries set status='cancelled',lease_token=null,lease_until=null
 where endpoint_hash=p_hash and owner_id<>p_owner and status in ('pending','leased');
 return jsonb_build_object('active',d.active);
end $$;

create or replace function public.qjl_push_unregister(p_owner text,p_hash text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update public.qjl_push_devices set active=false,updated_at=now() where endpoint_hash=p_hash and owner_id=p_owner;
 update public.qjl_push_deliveries set status='cancelled',lease_token=null,lease_until=null
 where endpoint_hash=p_hash and owner_id=p_owner and status in ('pending','leased');
 return jsonb_build_object('active',false);
end $$;

create or replace function public.qjl_push_state(p_owner text,p_hash text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare enabled boolean; latest record;
begin
 select active into enabled from public.qjl_push_devices where endpoint_hash=p_hash and owner_id=p_owner;
 select status,created_at,accepted_at into latest from public.qjl_push_deliveries where endpoint_hash=p_hash and owner_id=p_owner order by created_at desc limit 1;
 return jsonb_build_object('active',coalesce(enabled,false),'lastStatus',latest.status,'lastCreatedAt',latest.created_at,'lastAcceptedAt',latest.accepted_at);
end $$;

create or replace function public.qjl_push_prepare(p_now timestamptz default now())
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare vn timestamp; due timestamptz; expiry timestamptz; mon text; n integer;
begin
 vn:=p_now at time zone 'Asia/Ho_Chi_Minh';
 if vn::date<>(date_trunc('month',vn)+interval '1 month'-interval '1 day')::date or vn::time<time '17:30' then return 0; end if;
 mon:=to_char(vn,'YYYY-MM');
 due:=(vn::date+time '17:30') at time zone 'Asia/Ho_Chi_Minh';
 expiry:=(date_trunc('month',vn)+interval '1 month') at time zone 'Asia/Ho_Chi_Minh';
 insert into public.qjl_push_deliveries(endpoint_hash,owner_id,campaign,month,kind,payload,expires_at,next_attempt_at)
 select endpoint_hash,owner_id,'monthly:'||mon,mon,'monthly',
 jsonb_build_object('title','Nhắc hoàn tất logwork tháng '||to_char(vn,'MM/YYYY'),
 'body','Vui lòng kiểm tra và hoàn tất logwork tháng '||to_char(vn,'MM/YYYY')||' trước khi chốt công.',
 'month',mon,'tag','qjl-logwork-'||mon,'kind','monthly'),expiry,p_now
 from public.qjl_push_devices where active and enabled_at<=due
 on conflict(endpoint_hash,campaign) do nothing;
 get diagnostics n=row_count; return n;
end $$;

create or replace function public.qjl_push_test(p_owner text,p_hash text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.qjl_push_devices; job uuid; mon text;
begin
 select * into d from public.qjl_push_devices where endpoint_hash=p_hash and owner_id=p_owner and active for update;
 if not found then raise exception 'DEVICE_NOT_ACTIVE'; end if;
 if d.last_test_at>now()-interval '60 seconds' then raise exception 'TEST_RATE_LIMIT'; end if;
 update public.qjl_push_devices set last_test_at=now() where endpoint_hash=p_hash;
 mon:=to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM');
 insert into public.qjl_push_deliveries(endpoint_hash,owner_id,campaign,month,kind,payload,expires_at)
 values(p_hash,p_owner,'test:'||gen_random_uuid()::text,mon,'test',
 jsonb_build_object('title','Quick Jira Log · Thông báo thử','body','Thiết bị đã đăng ký nhận nhắc logwork lúc 17:30 ngày cuối tháng.','month',mon,'tag','qjl-logwork-test','kind','test'),now()+interval '5 minutes') returning id into job;
 return job;
end $$;

create or replace function public.qjl_push_claim(p_limit integer default 20,p_id uuid default null,p_now timestamptz default now())
returns table(id uuid,lease_token uuid,subscription jsonb,payload jsonb,expires_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update public.qjl_push_deliveries q set status='expired',lease_token=null,lease_until=null
 where q.status in ('pending','leased') and q.expires_at<=p_now;
 update public.qjl_push_deliveries q set status='failed',last_error='MAX_ATTEMPTS',lease_token=null,lease_until=null
 where q.status='leased' and q.lease_until<=p_now and q.attempts>=5;
 return query
 with candidates as (
 select q.id from public.qjl_push_deliveries q join public.qjl_push_devices d on d.endpoint_hash=q.endpoint_hash
 where d.active and d.owner_id=q.owner_id and q.expires_at>p_now and q.attempts<5
 and (p_id is null or q.id=p_id) and ((q.status='pending' and q.next_attempt_at<=p_now) or (q.status='leased' and q.lease_until<=p_now))
 order by q.created_at for update of q skip locked limit greatest(1,least(p_limit,20))
 ), claimed as (
 update public.qjl_push_deliveries q set status='leased',attempts=q.attempts+1,lease_token=gen_random_uuid(),lease_until=p_now+interval '90 seconds'
 from candidates c where q.id=c.id returning q.*
 ) select c.id,c.lease_token,d.subscription,c.payload,c.expires_at from claimed c join public.qjl_push_devices d on d.endpoint_hash=c.endpoint_hash;
end $$;

create or replace function public.qjl_push_verify(p_id uuid,p_token uuid)
returns boolean language sql security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.qjl_push_deliveries q join public.qjl_push_devices d on d.endpoint_hash=q.endpoint_hash
 where q.id=p_id and q.lease_token=p_token and q.status='leased' and q.lease_until>now() and q.expires_at>now() and d.active and d.owner_id=q.owner_id);
$$;

create or replace function public.qjl_push_finish(p_id uuid,p_token uuid,p_result text,p_error text default null)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare q public.qjl_push_deliveries;
begin
 if p_result not in ('accepted','retry','expired','failed') then raise exception 'INVALID_RESULT'; end if;
 select * into q from public.qjl_push_deliveries where id=p_id and lease_token=p_token and status='leased' for update;
 if not found then return false; end if;
 update public.qjl_push_deliveries set
 status=case when p_result='retry' then case when q.attempts>=5 then 'failed' else 'pending' end else p_result end,
 next_attempt_at=now()+make_interval(secs=>least(3600,(60*power(2,greatest(0,q.attempts-1)))::integer)),
 accepted_at=case when p_result='accepted' then now() else null end,
 last_error=left(p_error,100),lease_token=null,lease_until=null where id=p_id;
 if p_result='expired' then
 update public.qjl_push_devices set active=false,updated_at=now() where endpoint_hash=q.endpoint_hash and owner_id=q.owner_id;
 end if;
 return true;
end $$;

-- RPC access is server-only. RLS has no anonymous/authenticated policies.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'qjl_push_%' loop
 execute format('revoke all on function %s from public, anon, authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
