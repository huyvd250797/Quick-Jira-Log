-- Quick Jira Log V1.50.19. Additive migration, no changes to worklogs or company holidays.
begin;
create table if not exists public.qjl_theme_calendar(
 id boolean primary key default true check(id),
 config jsonb,revision bigint not null default 0,updated_by text,updated_at timestamptz not null default now());
insert into public.qjl_theme_calendar(id) values(true) on conflict do nothing;
alter table public.qjl_theme_calendar enable row level security;
revoke all on public.qjl_theme_calendar from public,anon,authenticated;
grant all on public.qjl_theme_calendar to service_role;
create or replace function public.qjl_theme_calendar_read()
returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('config',config,'revision',revision) from public.qjl_theme_calendar where id=true;
$$;
create or replace function public.qjl_theme_calendar_save(p_config jsonb,p_actor text,p_revision bigint)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare affected integer;
begin
 if lower(trim(p_actor))<>'huyvd' or p_actor is null then raise exception 'FORBIDDEN';end if;
 if p_config is null or jsonb_typeof(p_config)<>'object' or jsonb_typeof(p_config->'rules')<>'object' or jsonb_typeof(p_config->'order')<>'array' then raise exception 'INVALID_CONFIG';end if;
 update public.qjl_theme_calendar set config=p_config,revision=revision+1,updated_by=p_actor,updated_at=now() where id=true and revision=p_revision;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'CALENDAR_CONFLICT';end if;
 return public.qjl_theme_calendar_read();
end $$;
revoke all on function public.qjl_theme_calendar_read(),public.qjl_theme_calendar_save(jsonb,text,bigint) from public,anon,authenticated;
grant execute on function public.qjl_theme_calendar_read(),public.qjl_theme_calendar_save(jsonb,text,bigint) to service_role;
commit;
