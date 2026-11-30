-- Quick Jira Log V1.43.1: upgrade from V1.43.0, run AFTER migrations 001 and 003.
-- Additive content patch. Keep subscriptions, selected schedules, queue dedup and Cron.
begin;
create or replace function public.qjl_push_reminder_content(p_schedule text,p_date date)
returns jsonb language plpgsql stable set search_path=public,pg_temp as $$
declare content_schedule text; mon text;
begin
 if p_date is null or p_schedule is null or p_schedule not in ('daily','weekly','monthly') then raise exception 'INVALID_SCHEDULE'; end if;
 content_schedule:=p_schedule;
 if p_schedule='daily' then
  if p_date=(date_trunc('month',p_date)+interval '1 month'-interval '1 day')::date then content_schedule:='monthly';
  elsif extract(isodow from p_date)=5 then content_schedule:='weekly';
  end if;
 end if;
 mon:=to_char(p_date,'MM/YYYY');
 return jsonb_build_object(
 'title',case content_schedule when 'monthly' then 'Nhắc hoàn tất logwork tháng '||mon when 'weekly' then 'Nhắc hoàn tất logwork tuần' else 'Nhắc logwork hằng ngày' end,
 'body',case content_schedule when 'monthly' then 'Vui lòng kiểm tra và hoàn tất logwork tháng '||mon||' trước khi chốt công.' when 'weekly' then 'Đã 17:30 Thứ Sáu. Vui lòng kiểm tra và hoàn tất logwork tuần này.' else 'Đã 17:30. Vui lòng kiểm tra và hoàn tất logwork hôm nay.' end,
 'contentSchedule',content_schedule);
end $$;
revoke all on function public.qjl_push_reminder_content(text,date) from public,anon,authenticated;
grant execute on function public.qjl_push_reminder_content(text,date) to service_role;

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
  public.qjl_push_reminder_content(reminder_schedule,vn::date)||jsonb_build_object(
  'month',mon,'date',to_char(vn,'YYYY-MM-DD'),'tag','qjl-logwork-'||to_char(vn,'YYYY-MM-DD'),'kind',reminder_schedule),expiry,p_now,vn::date
 from eligible on conflict do nothing;
 get diagnostics n=row_count;return n;
end $$;

-- Update unsent daily payloads without adding jobs or changing selected schedule/kind.
update public.qjl_push_deliveries
 set payload=payload||public.qjl_push_reminder_content('daily',reminder_date)
 where kind='daily' and status='pending' and reminder_date is not null;
commit;
