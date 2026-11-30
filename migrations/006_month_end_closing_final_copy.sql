-- Quick Jira Log V1.44.1: direct upgrade from V1.43.2 or V1.44.0; run AFTER 001,003,004.
-- Self-contained: includes the idempotent structure from 005; do not run 005 afterward.
-- Keep existing subscriptions, selected schedules, VAPID and minute Cron from 002.
begin;
alter table public.qjl_push_deliveries add column if not exists reminder_slot text not null default '1730';
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.qjl_push_deliveries'::regclass and conname='qjl_push_slot_check') then
  alter table public.qjl_push_deliveries add constraint qjl_push_slot_check check(reminder_slot in ('1730','2100'));
 end if;
end $$;
drop index if exists public.qjl_push_one_reminder_per_day;
create unique index if not exists qjl_push_one_reminder_per_slot on public.qjl_push_deliveries(endpoint_hash,reminder_date,reminder_slot) where kind<>'test';

create or replace function public.qjl_push_month_close_date(p_date date)
returns date language sql immutable set search_path=public,pg_temp as $$
 with last_day as (select (date_trunc('month',p_date::timestamp)+interval '1 month'-interval '1 day')::date as d)
 select d-case extract(isodow from d)::integer when 6 then 1 when 7 then 2 else 0 end from last_day;
$$;

create or replace function public.qjl_push_reminder_content(p_schedule text,p_date date)
returns jsonb language plpgsql stable set search_path=public,pg_temp as $$
declare content_schedule text; mon text;
begin
 if p_date is null or p_schedule is null or p_schedule not in ('daily','weekly','monthly') then raise exception 'INVALID_SCHEDULE'; end if;
 content_schedule:=p_schedule;
 if p_schedule='daily' then
  if p_date=public.qjl_push_month_close_date(p_date) then content_schedule:='monthly';
  elsif extract(isodow from p_date)=5 then content_schedule:='weekly';
  end if;
 end if;
 mon:=to_char(p_date,'MM/YYYY');
 return jsonb_build_object(
 'title',case content_schedule when 'monthly' then 'Nhắc hoàn tất logwork tháng '||mon when 'weekly' then 'Nhắc hoàn tất logwork tuần' else 'Nhắc logwork hằng ngày' end,
 'body',case content_schedule when 'monthly' then 'Vui lòng kiểm tra và hoàn tất logwork tháng '||mon||' trước khi chốt công.' when 'weekly' then 'Đã 17:30 Thứ Sáu. Vui lòng kiểm tra và hoàn tất logwork tuần này.' else 'Đã 17:30. Vui lòng kiểm tra và hoàn tất logwork hôm nay.' end,
 'contentSchedule',content_schedule);
end $$;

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
   where endpoint_hash=p_hash and kind<>'test' and reminder_slot='1730' and status in ('pending','leased');
 end if;
 return jsonb_build_object('active',d.active,'schedule',p_schedule,'scheduleVersion',4);
end $$;

create or replace function public.qjl_push_state(p_owner text,p_hash text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare d public.qjl_push_devices; latest record;
begin
 select * into d from public.qjl_push_devices where endpoint_hash=p_hash and owner_id=p_owner;
 select status,created_at,accepted_at into latest from public.qjl_push_deliveries where endpoint_hash=p_hash and owner_id=p_owner order by created_at desc limit 1;
 return jsonb_build_object('active',coalesce(d.active,false),'schedule',coalesce(d.reminder_schedule,'daily'),'scheduleVersion',4,
 'lastStatus',latest.status,'lastCreatedAt',latest.created_at,'lastAcceptedAt',latest.accepted_at);
end $$;

create or replace function public.qjl_push_prepare(p_now timestamptz default now())
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare vn timestamp; due timestamptz; evening_due timestamptz; expiry timestamptz; regular_expiry timestamptz; mon text; n integer:=0; added integer; closing_day boolean;
begin
 vn:=p_now at time zone 'Asia/Ho_Chi_Minh';
 if vn::time<time '17:30' then return 0; end if;
 closing_day:=vn::date=public.qjl_push_month_close_date(vn::date);
 due:=(vn::date+time '17:30') at time zone 'Asia/Ho_Chi_Minh';
 evening_due:=(vn::date+time '21:00') at time zone 'Asia/Ho_Chi_Minh';
 expiry:=(vn::date+1) at time zone 'Asia/Ho_Chi_Minh';
 regular_expiry:=case when closing_day then evening_due else expiry end;
 mon:=to_char(vn,'YYYY-MM');
 -- Do not catch up the 17:30 round alongside the 21:00 closing round.
 if p_now<regular_expiry then
  with eligible as (
   select d.* from public.qjl_push_devices d where d.active and d.enabled_at<=due and d.schedule_updated_at<=due
    and (d.reminder_schedule='daily' or (d.reminder_schedule='weekly' and extract(isodow from vn)=5)
     or (d.reminder_schedule='monthly' and closing_day)) for update of d
  )
  insert into public.qjl_push_deliveries(endpoint_hash,owner_id,campaign,month,kind,payload,expires_at,next_attempt_at,reminder_date,reminder_slot)
  select endpoint_hash,owner_id,'scheduled:'||to_char(vn,'YYYY-MM-DD'),mon,reminder_schedule,
   public.qjl_push_reminder_content(reminder_schedule,vn::date)||jsonb_build_object('month',mon,'date',to_char(vn,'YYYY-MM-DD'),
    'tag','qjl-logwork-'||to_char(vn,'YYYY-MM-DD'),'kind',reminder_schedule,'slot','1730'),regular_expiry,p_now,vn::date,'1730'
  from eligible on conflict do nothing;
  get diagnostics added=row_count;n:=n+added;
 end if;
 if closing_day and p_now>=evening_due then
  with eligible as (
   select d.* from public.qjl_push_devices d where d.active and d.enabled_at<=evening_due for update of d
  )
  insert into public.qjl_push_deliveries(endpoint_hash,owner_id,campaign,month,kind,payload,expires_at,next_attempt_at,reminder_date,reminder_slot)
  select endpoint_hash,owner_id,'closing-2100:'||mon,mon,'monthly',
   jsonb_build_object('title','⚠️ Hoàn tất logwork tháng '||to_char(vn,'MM/YYYY'),
    'body','Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️',
    'month',mon,'date',to_char(vn,'YYYY-MM-DD'),'tag','qjl-logwork-'||to_char(vn,'YYYY-MM-DD')||'-2100',
    'kind','monthly','contentSchedule','monthly','slot','2100'),expiry,p_now,vn::date,'2100'
  from eligible on conflict do nothing;
  get diagnostics added=row_count;n:=n+added;
 end if;
 return n;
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
 where d.active and d.owner_id=q.owner_id and (q.kind='test' or q.reminder_slot='2100' or q.kind=d.reminder_schedule) and q.expires_at>p_now and q.attempts<5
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
 where q.id=p_id and q.lease_token=p_token and q.status='leased' and q.lease_until>now() and q.expires_at>now() and d.active and d.owner_id=q.owner_id and (q.kind='test' or q.reminder_slot='2100' or q.kind=d.reminder_schedule));
$$;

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
 jsonb_build_object('title','Quick Jira Log · Thông báo thử','body','Thiết bị đã đăng ký nhận nhắc logwork lúc 17:30 '||case d.reminder_schedule when 'daily' then 'hằng ngày.' when 'weekly' then 'Thứ Sáu hằng tuần.' else 'ngày chốt tháng (cuối tuần dời về Thứ Sáu).' end||' Có thêm nhắc chốt tháng lúc 21:00.','month',mon,'tag','qjl-logwork-test','kind','test'),now()+interval '5 minutes') returning id into job;
 return job;
end $$;

-- Retire old unsent month-end rounds on weekend dates; never resend accepted jobs.
update public.qjl_push_deliveries set status='cancelled',lease_token=null,lease_until=null
 where kind='monthly' and reminder_slot='1730' and status in ('pending','leased') and reminder_date<>public.qjl_push_month_close_date(reminder_date);
update public.qjl_push_deliveries
 set payload=payload||public.qjl_push_reminder_content(kind,reminder_date)||jsonb_build_object('slot','1730'),
 expires_at=least(expires_at,(reminder_date+time '21:00') at time zone 'Asia/Ho_Chi_Minh')
 where kind<>'test' and reminder_slot='1730' and status='pending' and reminder_date=public.qjl_push_month_close_date(reminder_date);
-- Also expire legacy leases at the boundary, so a late dispatcher cannot send 17:30 at 21:00.
update public.qjl_push_deliveries
 set expires_at=least(expires_at,(reminder_date+time '21:00') at time zone 'Asia/Ho_Chi_Minh')
 where kind<>'test' and reminder_slot='1730' and status in ('pending','leased') and reminder_date=public.qjl_push_month_close_date(reminder_date);
-- Daily weekend notifications remain daily, without the old month-end wording.
update public.qjl_push_deliveries set payload=payload||public.qjl_push_reminder_content(kind,reminder_date)
 where kind='daily' and reminder_slot='1730' and status='pending' and reminder_date<>public.qjl_push_month_close_date(reminder_date);

-- Refresh pending 21:00 copy from an earlier release; never enqueue or resend accepted jobs.
update public.qjl_push_deliveries
 set payload=payload||jsonb_build_object(
  'title','⚠️ Hoàn tất logwork tháng '||to_char(reminder_date,'MM/YYYY'),
  'body','Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️')
 where kind<>'test' and reminder_slot='2100' and status='pending' and reminder_date is not null;

-- All RPC helpers remain server-only.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'qjl_push_%' loop
  execute format('revoke all on function %s from public, anon, authenticated',f.signature);
  execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
commit;
