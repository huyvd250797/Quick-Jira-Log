'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),H=require('../lib/work-holidays'),UI=require('../lib/ui-tools'),Summary=require('../lib/worklog-summary'),P=require('../lib/batch-plan'),{PGlite}=require('@electric-sql/pglite');
const handler=require('../handlers/company-calendar').createHandler;
(async()=>{
 // Shared policy and AsyncLocalStorage isolation during overlapping requests.
 const rows=[{date:'2026-11-30',kind:'off',note:'Nghỉ thêm'},{date:'2026-11-28',kind:'working',note:'Làm bù'}];
 await Promise.all([H.withOverrides(rows,async()=>{await Promise.resolve();assert(!H.isWorkingDay('2026-11-30'));assert(H.isWorkingDay('2026-11-28'));assert.equal(H.lastWorkingDay('2026-11-01','2026-11-30'),'2026-11-28');assert(P.days('2026-11-28','week').includes('2026-11-28'));const r=P.allocate([{key:'QA-1'}],['2026-11-28','2026-11-30'],{},false);assert.equal(r.plans[0].date,'2026-11-28');const summary=UI.workSummary([{date:'2026-11-28',minutes:480,overtimeKnown:true,overtime:false}],'2026-11-28');assert.equal(summary.dayTarget,480);assert.equal(summary.weekTarget,2400);assert.equal(summary.weekly,480);assert.equal(Summary.aggregate([],{start:'2026-11-23',end:'2026-11-29'}).target,2400*60);}),H.withOverrides([],async()=>{assert(!H.isWorkingDay('2026-11-28'));assert(H.isWorkingDay('2026-11-30'));})]);
 // API rejects forged non-admin and origin; a stale shared revision is never overwritten.
 process.env.APP_PUBLIC_URL='https://fixture.example';let reads=0,writes=0,checks=0;
 const repo=()=>({rpc:async(name,args)=>{if(name==='qjl_calendar_read'){reads++;return {schemaVersion:1,revision:2,overrides:rows};}writes++;assert.equal(args.p_actor,'HuyVD');return {schemaVersion:1,revision:3,overrides:rows};}});
 async function call(user,method='GET',body={},origin='https://fixture.example'){
 let result;const res={setHeader(){},end(v){result=JSON.parse(v);}};
 await handler({config:()=>({}),getSession:()=>user?{me:{name:user}}:null,getMyself:async()=>{checks++;return {name:'HuyVD'};},repository:repo})({method,headers:{origin},body},res);return {status:res.statusCode,result};
 }
 assert.equal((await call(null)).status,401);assert.equal((await call('Other')).result.canEdit,false);assert.equal((await call('Other','POST',{owner:'HuyVD'})).status,403);assert.equal(writes,0);
 const input={start:'2026-11-30',end:'2026-11-30',kind:'off',note:'Nghỉ thêm',revision:2};
 assert.equal((await call('HuyVD','POST',input,'https://evil.example')).status,403);assert.equal((await call('HuyVD','POST',{...input,start:'2026-02-30'})).status,400);assert.equal((await call('HuyVD','POST',input)).status,200);assert.equal(writes,1);assert.equal(checks,2);
 const db=new PGlite();await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
 for(const file of ['001_month_end_push.sql','003_push_reminder_schedules.sql','004_push_daily_context.sql','006_month_end_closing_final_copy.sql','008_company_work_calendar.sql'])await db.exec(fs.readFileSync(__dirname+'/../migrations/'+file,'utf8'));
 const migration=fs.readFileSync(__dirname+'/../migrations/008_company_work_calendar.sql','utf8');assert(!/[^\x00-\x7f]/.test(migration));await db.exec(migration);
 const rpc=async(name,args=[])=> (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) v`,args)).rows[0].v;
 const date=async(name,d)=>{const v=await rpc(name,[d]);return v?new Date(v).toISOString().slice(0,10):null;};
 // All seven original defaults match Node, including lunar dates, across supported years.
 for(const year of [1900,2026,2027,2028,2199]){const defaults=(await db.query('select day,label from qjl_calendar_defaults where extract(year from day)=$1 order by day',[year])).rows;assert.equal(defaults.length,7);for(const [i,h]of H.list(year).entries()){assert.equal(new Date(defaults[i].day).toISOString().slice(0,10),h.date);assert.equal(defaults[i].label,h.name);}}
 let rev=0;async function save(start,end,kind,note='Điều chỉnh'){const r=await rpc('qjl_calendar_save',[start,end,kind,note,'HuyVD',rev]);rev=r.revision;return r;}
 await save('2026-11-30','2026-11-30','off');assert.equal(await date('qjl_push_month_close_date','2026-11-01'),'2026-11-27');
 await save('2026-11-27','2026-11-27','off');assert.equal(await date('qjl_push_month_close_date','2026-11-01'),'2026-11-26');assert.equal(await date('qjl_calendar_week_close','2026-11-23'),'2026-11-26');
 await save('2026-11-28','2026-11-28','working');assert.equal(await date('qjl_push_month_close_date','2026-11-01'),'2026-11-28');assert.equal(await date('qjl_calendar_week_close','2026-11-23'),'2026-11-28');
 await assert.rejects(()=>rpc('qjl_calendar_save',['2026-11-28','2026-11-28','off','x','HuyVD',0]),/CALENDAR_CONFLICT/);
 await save('2026-11-29','2026-11-29','working');assert.equal(await date('qjl_calendar_week_close','2026-11-23'),'2026-11-29');await save('2026-11-29','2026-11-29','reset','');
 assert.equal(await date('qjl_push_month_close_date','2027-04-01'),'2027-04-29','Default Apr 30 holiday is skipped');
 const register=async(n,mode)=>{const hash=String(n).repeat(64);await rpc('qjl_push_register_v2',['boss',hash,{endpoint:'https://fcm.googleapis.com/fcm/send/x',keys:{}},mode]);await db.query("update qjl_push_devices set enabled_at='2020-01-01',schedule_updated_at='2020-01-01' where endpoint_hash=$1",[hash]);};
 await register(1,'daily');await register(2,'weekly');await register(3,'monthly');
 assert.equal(await rpc('qjl_push_prepare',['2026-11-27T10:30Z']),0,'Off Friday sends nothing');assert.equal(await rpc('qjl_push_prepare',['2026-11-28T10:30Z']),3,'Saturday makeup closes week and month');
 let jobs=(await db.query('select * from qjl_push_deliveries')).rows;assert.equal(jobs.length,3);for(const q of jobs){assert.equal(q.payload.contentSchedule,'monthly');assert.equal(q.payload.body,'Vui lòng kiểm tra và hoàn tất logwork tháng 11/2026 trước khi chốt công.');}
 assert.equal(await rpc('qjl_push_prepare',['2026-11-28T14:00Z']),3);assert.equal(await rpc('qjl_push_prepare',['2026-11-28T14:01Z']),0);jobs=(await db.query("select * from qjl_push_deliveries where reminder_slot='2100'")).rows;assert.equal(jobs[0].payload.title,'⚠️ Hoàn tất logwork tháng 11/2026');assert.equal(jobs[0].payload.body,'Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️');
 // Move closing day after enqueue: cancel both pending rounds on invalid date.
 await save('2026-11-28','2026-11-28','off');assert.equal((await db.query("select count(*)::int n from qjl_push_deliveries where status in ('pending','leased')")).rows[0].n,0);
 await save('2026-11-28','2026-11-28','working');assert.equal(await rpc('qjl_push_prepare',['2026-11-28T14:00Z']),3,'Revive cancelled evening only, without 17:30 catchup');
 await db.exec("update qjl_push_deliveries set status='accepted' where reminder_slot='2100';");await save('2026-11-29','2026-11-29','working');assert.equal(await rpc('qjl_push_prepare',['2026-11-29T14:00Z']),0,'Accepted monthly evening never resends after moving closing day');
 await save('2027-02-01','2027-02-28','off');assert.equal(await date('qjl_push_month_close_date','2027-02-01'),null);assert.equal(await date('qjl_calendar_week_close','2027-02-08'),null);assert.equal(await rpc('qjl_push_prepare',['2027-02-28T14:00Z']),0);
 // Ordinary weekly context no longer assumes Friday; daily priority week then month.
 await save('2027-03-12','2027-03-12','off');const content=await rpc('qjl_push_reminder_content',['daily','2027-03-11']);assert.equal(content.contentSchedule,'weekly');assert.equal(content.body,'Đã 17:30. Vui lòng kiểm tra và hoàn tất logwork tuần này.');
 assert.equal((await rpc('qjl_push_reminder_content',['daily','2027-03-10'])).contentSchedule,'daily');
 // A cancelled monthly campaign moves to the new closing date instead of violating its unique key.
 await db.exec('truncate qjl_push_deliveries;');
 assert.equal(await date('qjl_push_month_close_date','2030-06-01'),'2030-06-28');
 assert.equal(await rpc('qjl_push_prepare',['2030-06-28T14:00Z']),3);
 await save('2030-06-29','2030-06-29','working');
 assert.equal(await rpc('qjl_push_prepare',['2030-06-29T14:00Z']),3);
 assert.equal((await db.query("select count(*)::int n from qjl_push_deliveries where reminder_slot='2100' and reminder_date='2030-06-29' and status='pending'")).rows[0].n,3);
 // A dispatch lease on a now-invalid working day cannot pass final verification.
 const claimed=(await db.query("select * from qjl_push_claim(20,null,'2030-06-29T14:01Z')")).rows;assert.equal(claimed.length,3);
 assert(await rpc('qjl_push_verify',[claimed[0].id,claimed[0].lease_token]));
 await save('2030-06-29','2030-06-29','off');assert.equal(await rpc('qjl_push_verify',[claimed[0].id,claimed[0].lease_token]),false);
 // Exhaustive ordinary/leap-year closing parity uses the very same unchanged defaults.
 for(const year of [2027,2028,2029])for(let m=1;m<=12;m++){
 const start=year+'-'+String(m).padStart(2,'0')+'-01',end=new Date(Date.UTC(year,m,0)).toISOString().slice(0,10);
 const shared=await rpc('qjl_calendar_read');const expected=await H.withOverrides(shared.overrides,()=>H.lastWorkingDay(start,end));assert.equal(await date('qjl_push_month_close_date',start),expected);
 }
 await db.exec(migration);assert.equal((await rpc('qjl_calendar_read')).revision,rev,'Rerun preserves company adjustments and revision');assert.equal((await rpc('qjl_push_state',['boss','1'.repeat(64)])).scheduleVersion,5);
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(()=>rpc('qjl_calendar_read'),/permission denied/);await assert.rejects(()=>db.query('select * from qjl_calendar_overrides'),/permission denied/);await db.exec('reset role');}
 await db.close();console.log('PASS company calendar: admin/auth/origin validation, original defaults/lunar parity, isolated request policy, makeup weekends, targets/allocation, weekly/monthly closing, 17:30/21:00 Unicode/dedup, queue reconciliation, revision conflict, empty periods, permissions and migration rerun.');
})().catch(e=>{console.error(e);process.exitCode=1;});
