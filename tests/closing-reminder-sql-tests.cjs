'use strict';
const {PGlite}=require('@electric-sql/pglite'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const db=new PGlite();await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
 for(const name of ['001_month_end_push.sql','003_push_reminder_schedules.sql','004_push_daily_context.sql','006_month_end_closing_final_copy.sql'])await db.exec(fs.readFileSync(__dirname+'/../migrations/'+name,'utf8'));
 assert.equal((await db.query("select (public.qjl_push_state('boss',repeat('0',64))->>'scheduleVersion')::int as v")).rows[0].v,4);
 const migration=fs.readFileSync(__dirname+'/../migrations/006_month_end_closing_final_copy.sql','utf8');await db.exec(migration);
 const call=async(name,args=[])=>{return (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as v`,args)).rows[0].v;};
 const hash=n=>String(n).repeat(64),sub={endpoint:'https://fcm.googleapis.com/fcm/send/fixture',keys:{}};
 const reset=()=>db.exec('truncate qjl_push_deliveries,qjl_push_devices;');
 const register=async(n,mode)=>{await call('qjl_push_register_v2',['boss',hash(n),sub,mode]);await db.query("update qjl_push_devices set enabled_at='2020-01-01',schedule_updated_at='2020-01-01' where endpoint_hash=$1",[hash(n)]);};
 const body='Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️';
 // Cover every month of two ordinary years and the leap-year February boundary.
 for(const year of [2026,2027,2028])for(let m=0;m<12;m++){
  const last=new Date(Date.UTC(year,m+1,0)),dow=last.getUTCDay();if(dow===6)last.setUTCDate(last.getUTCDate()-1);if(dow===0)last.setUTCDate(last.getUTCDate()-2);
  const expected=last.toISOString().slice(0,10),actual=await call('qjl_push_month_close_date',[`${year}-${String(m+1).padStart(2,'0')}-01`]);assert.equal(new Date(actual).toISOString().slice(0,10),expected);
 }
 for(const [day,month] of [['2026-02-27','02/2026'],['2026-05-29','05/2026'],['2026-11-30','11/2026'],['2027-04-30','04/2027'],['2028-02-29','02/2028'],['2026-12-31','12/2026']]){
  await reset();await register(1,'daily');await register(2,'weekly');await register(3,'monthly');
  const regularCount=new Date(day+'T00:00Z').getUTCDay()===5?3:2;
  assert.equal(await call('qjl_push_prepare',[day+'T10:29:59Z']),0);
  assert.equal(await call('qjl_push_prepare',[day+'T10:30:00Z']),regularCount);
  assert.equal(await call('qjl_push_prepare',[day+'T13:59:59Z']),0);
  assert.equal(await call('qjl_push_prepare',[day+'T14:00:00Z']),3,'21:00 applies once to all enabled schedules');
  assert.equal(await call('qjl_push_prepare',[day+'T14:01:00Z']),0);
  const jobs=(await db.query('select * from qjl_push_deliveries')).rows,evening=jobs.filter(x=>x.reminder_slot==='2100');
  assert.equal(jobs.length,regularCount+3);assert.equal(evening.length,3);
  for(const q of evening){assert.equal(q.payload.title,'⚠️ Hoàn tất logwork tháng '+month);assert.equal(q.payload.body,body);assert.equal(q.payload.slot,'2100');assert(q.payload.tag.endsWith('-2100'));assert.equal(q.campaign,'closing-2100:'+day.slice(0,7));}
  const daily=jobs.find(x=>x.endpoint_hash===hash(1)&&x.reminder_slot==='1730');assert.equal(daily.payload.contentSchedule,'monthly','Daily message follows shifted closing date');
  assert(new Date(daily.expires_at).getTime()===Date.parse(day+'T14:00Z'),'17:30 expires at 21:00 on closing day');
  await db.exec(migration);assert.equal(await call('qjl_push_prepare',[day+'T14:02Z']),0,'Migration rerun cannot resend either slot');
 }
 // Actual weekend month-end is not a second closing day; daily reminders remain ordinary.
 for(const day of ['2026-05-30','2026-05-31','2026-02-28']){
  await reset();await register(1,'daily');await register(2,'weekly');await register(3,'monthly');assert.equal(await call('qjl_push_prepare',[day+'T10:30Z']),1);
  assert.equal(await call('qjl_push_prepare',[day+'T14:00Z']),0);const q=(await db.query('select * from qjl_push_deliveries')).rows[0];assert.equal(q.kind,'daily');assert.equal(q.payload.contentSchedule,'daily');
 }
 // First tick at 21:00 never releases an old 17:30 round alongside it.
 await reset();await register(1,'weekly');assert.equal(await call('qjl_push_prepare',['2027-04-30T14:00Z']),1);
 let q=(await db.query('select * from qjl_push_claim(20,null,$1)',['2027-04-30T14:00Z'])).rows[0];assert(q,'Weekly selection can claim the independent monthly closing round');assert(await call('qjl_push_verify',[q.id,q.lease_token]));
 await call('qjl_push_schedule',['boss',hash(1),'daily']);assert(await call('qjl_push_verify',[q.id,q.lease_token]),'Changing radio does not cancel the independent closing round');
 assert(await call('qjl_push_finish',[q.id,q.lease_token,'accepted']));assert.equal(await call('qjl_push_prepare',['2027-04-30T14:05Z']),0);
 await db.exec(migration);assert.equal((await call('qjl_push_state',['boss',hash(1)])).schedule,'daily');assert.equal((await db.query("select count(*)::int as n from qjl_push_deliveries where status='accepted'")).rows[0].n,1);
 await reset();await register(1,'monthly');await register(2,'daily');await db.query("update qjl_push_devices set enabled_at='2027-04-30T13:00Z' where endpoint_hash=$1",[hash(1)]);await db.query("update qjl_push_devices set enabled_at='2027-04-30T14:01Z' where endpoint_hash=$1",[hash(2)]);
 assert.equal(await call('qjl_push_prepare',['2027-04-30T14:05Z']),1,'Enabled at 20:00 gets 21:00; enabled after 21:00 does not catch up');
 await call('qjl_push_unregister',['boss',hash(1)]);assert.equal((await db.query('select * from qjl_push_claim(20,null,$1)',['2027-04-30T14:06Z'])).rows.length,0,'Off cancels closing too');
 await reset();await register(1,'weekly');assert.equal(await call('qjl_push_prepare',['2027-04-23T10:30Z']),1);assert.equal(await call('qjl_push_prepare',['2027-04-23T14:00Z']),0,'Ordinary Friday has no 21:00 reminder');
 const testId=await call('qjl_push_test',['boss',hash(1)]);const testPayload=(await db.query('select payload from qjl_push_deliveries where id=$1',[testId])).rows[0].payload;assert.match(testPayload.body,/21:00/);assert.equal(testPayload.kind,'test');
 // Upgrade already-installed V1.44.0 with an unsent old-copy evening job.
 await reset();await db.exec(fs.readFileSync(__dirname+'/../migrations/005_month_end_closing_reminders.sql','utf8'));await register(1,'monthly');assert.equal(await call('qjl_push_prepare',['2027-04-30T14:00Z']),1);
 const oldJob=(await db.query('select * from qjl_push_deliveries')).rows[0];assert.match(oldJob.payload.title,/Còn 3 giờ/);
 await db.exec(migration);const corrected=(await db.query('select * from qjl_push_deliveries')).rows[0];assert.equal(corrected.id,oldJob.id);assert.equal(corrected.payload.title,'⚠️ Hoàn tất logwork tháng 04/2027');assert.equal(corrected.payload.body,body);assert.equal((await call('qjl_push_state',['boss',hash(1)])).schedule,'monthly');
 await db.query("update qjl_push_deliveries set status='accepted' where id=$1",[oldJob.id]);await db.exec(migration);assert.equal(await call('qjl_push_prepare',['2027-04-30T14:10Z']),0);assert.equal((await db.query('select count(*)::int as n from qjl_push_deliveries')).rows[0].n,1,'Copy patch never resends a prior job');
 await db.exec('set role anon;');await assert.rejects(()=>call('qjl_push_month_close_date',['2027-04-30']),/permission denied/);await db.exec('reset role;');
 await db.close();console.log('PASS closing SQL: 36 months/weekend shift/leap year, exact 21:00 copy, separate slots, dedup/rerun, all schedules, shifted daily context, no second weekend round, no 17:30 catch-up at 21:00, late opt-in/off and claim/verify/finish.');
})().catch(e=>{console.error(e);process.exitCode=1;});
