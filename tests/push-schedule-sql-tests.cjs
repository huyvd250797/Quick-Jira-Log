'use strict';
const {PGlite}=require('@electric-sql/pglite'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const db=new PGlite();await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
 await db.exec(fs.readFileSync(__dirname+'/../migrations/001_month_end_push.sql','utf8'));
 const migration=fs.readFileSync(__dirname+'/../migrations/003_push_reminder_schedules.sql','utf8');
 const call=async(name,args=[])=>{return (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as v`,args)).rows[0].v;};
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/unit',keys:{}},hash=n=>String(n).repeat(64);
 await call('qjl_push_register',['boss',hash(1),sub]);
 await db.exec("insert into qjl_push_deliveries(endpoint_hash,owner_id,campaign,month,kind,payload,status,created_at,expires_at) values('"+hash(1)+"','boss','monthly:2027-04','2027-04','monthly','{}','accepted','2027-04-30 10:30Z','2027-05-01 00:00Z');");
 await db.exec(migration);await db.exec(migration);
 assert.equal((await call('qjl_push_state',['boss',hash(1)])).schedule,'daily','Existing subscriptions adopt requested daily default');
 const reset=async()=>db.exec('truncate qjl_push_deliveries,qjl_push_devices;');
 const reg=async(n,mode)=>{await call('qjl_push_register_v2',['boss',hash(n),sub,mode]);await db.query("update qjl_push_devices set enabled_at='2020-01-01',schedule_updated_at='2020-01-01' where endpoint_hash=$1",[hash(n)]);};
 // Legacy accepted delivery prevents another schedule on the same date after upgrade.
 await db.exec("update qjl_push_devices set enabled_at='2020-01-01',schedule_updated_at='2020-01-01';");
 assert.equal(await call('qjl_push_prepare',['2027-04-30T10:30Z']),0);
 for(const [day,modes] of [['2027-04-29',['daily']],['2027-04-23',['daily','weekly']],['2027-04-30',['daily','weekly','monthly']],['2026-11-30',['daily','monthly']],['2028-02-29',['daily','monthly']],['2026-02-28',['daily','monthly']],['2026-01-31',['daily','monthly']]]){
  await reset();await reg(1,'daily');await reg(2,'weekly');await reg(3,'monthly');
  assert.equal(await call('qjl_push_prepare',[day+'T10:29:59Z']),0);
  assert.equal(await call('qjl_push_prepare',[day+'T10:30:00Z']),modes.length,day);
  assert.equal(await call('qjl_push_prepare',[day+'T12:00:00Z']),0,'Repeated ticks never duplicate');
  const jobs=(await db.query('select * from qjl_push_deliveries order by kind')).rows;
  assert.deepEqual(jobs.map(j=>j.kind),modes.slice().sort());
  assert(jobs.every(j=>j.campaign==='scheduled:'+day&&j.payload.date===day&&j.payload.month===day.slice(0,7)));
  assert.equal(new Set(jobs.map(j=>j.endpoint_hash)).size,modes.length,'Each device gets only its selected type, including Friday/month-end collision');
 }
 await reset();await reg(1,'daily');await call('qjl_push_prepare',['2027-04-30T10:30Z']);
 let job=(await db.query("select * from qjl_push_claim(20,null,'2027-04-30T10:30Z')")).rows[0];assert(job);
 await call('qjl_push_schedule',['boss',hash(1),'monthly']);assert.equal(await call('qjl_push_verify',[job.id,job.lease_token]),false,'Switching invalidates leased old schedule');
 assert.equal((await db.query('select status from qjl_push_deliveries')).rows[0].status,'cancelled');
 assert.equal(await call('qjl_push_prepare',['2027-04-30T10:31Z']),0,'A same-day switch cannot make a second campaign');
 assert.equal(await call('qjl_push_prepare',['2027-05-01T10:30Z']),0,'Monthly schedule never also runs daily');
 await db.exec(migration);assert.equal((await call('qjl_push_state',['boss',hash(1)])).schedule,'monthly','Rerun preserves chosen mode');
 await reset();await reg(1,'weekly');await assert.rejects(()=>call('qjl_push_schedule',['other',hash(1),'daily']),/DEVICE_NOT_ACTIVE/);
 await assert.rejects(()=>call('qjl_push_schedule',['boss',hash(1),'all']),/INVALID_SCHEDULE/);
 await db.query("update qjl_push_devices set schedule_updated_at='2027-04-30T10:31Z'");assert.equal(await call('qjl_push_prepare',['2027-04-30T12:00Z']),0,'Changes after deadline apply from next eligible occurrence');
 assert.equal(await call('qjl_push_prepare',['2027-05-07T10:30Z']),1);
 await call('qjl_push_unregister',['boss',hash(1)]);assert.equal(await call('qjl_push_prepare',['2027-05-14T10:30Z']),0);
 await db.exec('set role anon;');await assert.rejects(()=>call('qjl_push_schedule',['boss',hash(1),'daily']),/permission denied/);await db.exec('reset role;');
 await db.close();console.log('PASS schedule SQL: upgrade/rerun, daily default, Friday/month-end overlap, 28/29/30/31 days, VN 17:30, one per device/date, mode-change lease cancellation, no retroactive sends, ownership/permissions.');
})().catch(e=>{console.error(e);process.exitCode=1;});
