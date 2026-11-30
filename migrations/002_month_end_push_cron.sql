-- Run AFTER 001, deploy, and storing these two secrets in Supabase Vault:
-- qjl_push_app_origin: the HTTPS origin only, e.g. https://your-app.vercel.app
-- qjl_push_cron_secret: exactly the same PUSH_CRON_SECRET as hosting.
-- No credentials are hardcoded in this migration or cron.job.command.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
do $$ begin
 if (select count(*) from vault.decrypted_secrets where name='qjl_push_app_origin')<>1
 or (select count(*) from vault.decrypted_secrets where name='qjl_push_cron_secret')<>1 then
 raise exception 'Create exactly one qjl_push_app_origin and one qjl_push_cron_secret in Supabase Vault first';
 end if;
end $$;
select cron.schedule('qjl-month-end-logwork-reminders','* * * * *',$cron$
 select net.http_post(
  url:=(select rtrim(decrypted_secret,'/') from vault.decrypted_secrets where name='qjl_push_app_origin' limit 1)||'/api?action=push-dispatch',
  headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='qjl_push_cron_secret' limit 1)),
  body:='{}'::jsonb,timeout_milliseconds:=55000
 );
$cron$);
-- The worker checks Vietnam local calendar in the database. No UTC conversion in cron required.
-- Pause: select cron.unschedule('qjl-month-end-logwork-reminders');
