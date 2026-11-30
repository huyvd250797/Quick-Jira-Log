-- Quick Jira Log V1.43.0: run AFTER 001. Existing V1.42.x installations keep Cron from 002.
-- Existing devices move to daily (requested default). Does not reset subscriptions or keys.
begin;
alter table public.qjl_push_devices add column if not exists reminder_schedule text not null default 'daily';
alter table public.qjl_push_devices add column if not exists schedule_updated_at timestamptz not null default now();
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.qjl_push_devices'::regclass and conname='qjl_push_devices_schedule_check') then
 alter table public.qjl_push_devices add constraint qjl_push_devices_schedule_check check(reminder_schedule in ('daily','weekly','monthly'));
 end if;
end $$;
alter table public.qjl_push_deliveries drop constraint if exists qjl_push_deliveries_kind_check;
alter table public.qjl_push_deliveries add constraint qjl_push_deliveries_kind_check check(kind in ('daily','weekly','monthly','test'));
alter table public.qjl_push_deliveries add column if not exists reminder_date date;
update public.qjl_push_deliveries set reminder_date=(created_at at time zone 'Asia/Ho_Chi_Minh')::date where kind<>'test' and reminder_date is null;
create unique index if not exists qjl_push_one_reminder_per_day on public.qjl_push_deliveries(endpoint_hash,reminder_date) where kind<>'test';
-- Cancel legacy monthly queue only on first installation, not on reruns after new jobs exist.
update public.qjl_push_deliveries set status='cancelled',lease_token=null,lease_until=null
 where kind<>'test' and campaign like 'monthly:%' and status in ('pending','leased');

create or replace function public.qjl_push_schedule(p_owner text,p_hash text,p_schedule text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.qjl_push_devices;
begin
 if p_schedule is null or p_schedule not in ('daily','weekly','monthly') then raise exception 'INVALID_SCHEDULE'; end if;
 select * into d from public.qjl_push_devices where endpoint_hash=p_hash and owner_id=p_owner for update;
 if not found then raise exception 'DEVICE_NOT_ACTIVE'; end if;
 if d.reminder_schedule<>p_schedule then
  update public.qjl_push_devices set reminder_schedule=p_schedule,schedule_updated_at=now(),updated_at=now() where endpoint_hash=p_hash;
  update public.qjl_push_deliveries set status='cancelled',lease_token=null,lease_until=null
   where endpoint_hash=p_hash and kind<>'test' and status in ('pending','leased');
 end if;
 return jsonb_build_object('active',d.active,'schedule',p_schedule,'scheduleVersion',2);
end $$;

create or replace function public.qjl_push_register_v2(p_owner text,p_hash text,p_subscription jsonb,p_schedule text default 'daily')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_schedule is null or p_schedule not in ('daily','weekly','monthly') then raise exception 'INVALID_SCHEDULE'; end if;
 perform public.qjl_push_register(p_owner,p_hash,p_subscription);
 return public.qjl_push_schedule(p_owner,p_hash,p_schedule);
end $$;

create or replace function public.qjl_push_state(p_owner text,p_hash text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.qjl_push_devices; latest record;
begin
 select * into d from public.qjl_push_devices where endpoint_hash=p_hash and owner_id=p_owner;
 select status,created_at,accepted_at into latest from public.qjl_push_deliveries where endpoint_hash=p_hash and owner_id=p_owner order by created_at desc limit 1;
 return jsonb_build_object('active',coalesce(d.active,false),'schedule',coalesce(d.reminder_schedule,'daily'),'scheduleVersion',2,
 'lastStatus',latest.status,'lastCreatedAt',latest.created_at,'lastAcceptedAt',latest.accepted_at);
end $$;

create or replace function public.qjl_push_prepare(p_now timestamptz default now())
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare vn timestamp; due timestamptz; expiry timestamptz; mon text; n integer;
begin
 vn:=p_now at time zone 'Asia/Ho_Chi_Minh';
 if vn::time<time '17:30' then return 0; end if;
 due:=(vn::date+time '17:30') at time zone 'Asia/Ho_Chi_Minh';
 expiry:=(vn::date+1) at time zone 'Asia/Ho_Chi_Minh';mon:=to_char(vn,'YYYY-MM');
 with eligible as (
  select d.* from public.qjl_push_devices d where d.active and d.enabled_at<=due and d.schedule_updated_at<=due
   and (d.reminder_schedule='daily' or (d.reminder_schedule='weekly' and extract(isodow from vn)=5)
    or (d.reminder_schedule='monthly' and vn::date=(date_trunc('month',vn)+interval '1 month'-interval '1 day')::date))
  for update of d
 )
 insert into public.qjl_push_deliveries(endpoint_hash,owner_id,campaign,month,kind,payload,expires_at,next_attempt_at,reminder_date)
 select endpoint_hash,owner_id,'scheduled:'||to_char(vn,'YYYY-MM-DD'),mon,reminder_schedule,
  jsonb_build_object('title',case reminder_schedule when 'daily' then 'Nhắc logwork hằng ngày' when 'weekly' then 'Nhắc hoàn tất logwork tuần' else 'Nhắc hoàn tất logwork tháng '||to_char(vn,'MM/YYYY') end,
  'body',case reminder_schedule when 'daily' then 'Đã 17:30. Vui lòng kiểm tra và hoàn tất logwork hôm nay.' when 'weekly' then 'Đã 17:30 Thứ Sáu. Vui lòng kiểm tra và hoàn tất logwork tuần này.' else 'Vui lòng kiểm tra và hoàn tất logwork tháng '||to_char(vn,'MM/YYYY')||' trước khi chốt công.' end,
  'month',mon,'date',to_char(vn,'YYYY-MM-DD'),'tag','qjl-logwork-'||to_char(vn,'YYYY-MM-DD'),'kind',reminder_schedule),expiry,p_now,vn::date
 from eligible on conflict do nothing;
 get diagnostics n=row_count;return n;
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
 jsonb_build_object('title','Quick Jira Log · Thông báo thử','body','Thiết bị đã đăng ký nhận nhắc logwork lúc 17:30 '||case d.reminder_schedule when 'daily' then 'hằng ngày.' when 'weekly' then 'Thứ Sáu hằng tuần.' else 'ngày cuối tháng.' end,'month',mon,'tag','qjl-logwork-test','kind','test'),now()+interval '5 minutes') returning id into job;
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
 where d.active and d.owner_id=q.owner_id and (q.kind='test' or q.kind=d.reminder_schedule) and q.expires_at>p_now and q.attempts<5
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
 where q.id=p_id and q.lease_token=p_token and q.status='leased' and q.lease_until>now() and q.expires_at>now() and d.active and d.owner_id=q.owner_id and (q.kind='test' or q.kind=d.reminder_schedule));
$$;

-- RPC access is server-only. RLS has no anonymous/authenticated policies.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'qjl_push_%' loop
 execute format('revoke all on function %s from public, anon, authenticated',f.signature);
 execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;

commit;
