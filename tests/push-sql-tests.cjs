'use strict';
const {PGlite}=require('@electric-sql/pglite'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const db=new PGlite();await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
 const sql=fs.readFileSync(__dirname+'/../migrations/001_month_end_push.sql','utf8');await db.exec(sql);await db.exec(sql);
 const call=async(name,args=[])=>{const p=args.map((_,i)=>'$'+(i+1)).join(',');return (await db.query(`select public.${name}(${p}) as value`,args)).rows[0]?.value;};
 const hash='a'.repeat(64),sub={endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'test',auth:'test'}};
 const register=()=>call('qjl_push_register',['boss',hash,sub]);
 for(const [day,before,at] of [
 ['2026-01-31','2026-01-31T10:29:59Z','2026-01-31T10:30:00Z'],
 ['2026-02-28','2026-02-28T10:29:59Z','2026-02-28T10:30:00Z'],
 ['2028-02-29','2028-02-29T10:29:59Z','2028-02-29T10:30:00Z'],
 ['2027-04-30','2027-04-30T10:29:59Z','2027-04-30T10:30:00Z'],
 ['2026-11-30','2026-11-30T10:29:59Z','2026-11-30T10:30:00Z']]){
 await db.exec('truncate public.qjl_push_deliveries,public.qjl_push_devices;');await register();await db.exec("update public.qjl_push_devices set enabled_at='2020-01-01';");
 assert.equal(await call('qjl_push_prepare',[before]),0);assert.equal(await call('qjl_push_prepare',[at]),1,day+' must enqueue at 17:30 VN');assert.equal(await call('qjl_push_prepare',[at]),0,'Duplicate ticks are idempotent');
 const row=(await db.query('select month,payload,expires_at from qjl_push_deliveries')).rows[0];assert.equal(row.month,day.slice(0,7));assert.equal(row.payload.month,day.slice(0,7));
 await db.exec("update public.qjl_push_devices set enabled_at='2199-01-01';delete from public.qjl_push_deliveries;");assert.equal(await call('qjl_push_prepare',[at]),0,'Newly enabled after due time does not receive an old round');
 }
 await db.exec('truncate public.qjl_push_deliveries,public.qjl_push_devices;');await register();
 const state=await call('qjl_push_state',['boss',hash]);assert(state.active);assert.equal(state.lastStatus,null);
 await call('qjl_push_unregister',['another',hash]);assert((await call('qjl_push_state',['boss',hash])).active,'Unsubscribe is owner-scoped');
 await assert.rejects(()=>call('qjl_push_test',['another',hash]),/DEVICE_NOT_ACTIVE/);
 const job=await call('qjl_push_test',['boss',hash]);await assert.rejects(()=>call('qjl_push_test',['boss',hash]),/TEST_RATE_LIMIT/);
 let rows=(await db.query('select * from public.qjl_push_claim(20,$1)',[job])).rows;assert.equal(rows.length,1);let lease=rows[0];
 assert.equal((await db.query('select * from public.qjl_push_claim()')).rows.length,0,'Concurrent dispatcher does not reclaim a live lease');
 assert(await call('qjl_push_verify',[job,lease.lease_token]));assert.equal(await call('qjl_push_finish',[job,'00000000-0000-0000-0000-000000000000','accepted']),false);
 await call('qjl_push_finish',[job,lease.lease_token,'retry','NETWORK_ERROR']);let queued=(await db.query('select * from qjl_push_deliveries where id=$1',[job])).rows[0];assert.equal(queued.status,'pending');assert(queued.next_attempt_at>new Date());
 await db.query("update qjl_push_deliveries set next_attempt_at=now()-interval '1 minute' where id=$1",[job]);lease=(await db.query('select * from qjl_push_claim(20,$1)',[job])).rows[0];
 await call('qjl_push_finish',[job,lease.lease_token,'accepted']);assert.equal((await call('qjl_push_state',['boss',hash])).lastStatus,'accepted');
 await db.exec("update qjl_push_devices set last_test_at=null;");const second=await call('qjl_push_test',['boss',hash]);lease=(await db.query('select * from qjl_push_claim(20,$1)',[second])).rows[0];
 await call('qjl_push_register',['new-owner',hash,sub]);assert.equal(await call('qjl_push_verify',[second,lease.lease_token]),false,'Rebinding cancels prior owner jobs');
 assert.equal((await db.query('select status from qjl_push_deliveries where id=$1',[second])).rows[0].status,'cancelled');
 await assert.rejects(()=>call('qjl_push_test',['new-owner',hash]),/TEST_RATE_LIMIT/);await db.exec('update qjl_push_devices set last_test_at=null;');
 const third=await call('qjl_push_test',['new-owner',hash]);lease=(await db.query('select * from qjl_push_claim(20,$1)',[third])).rows[0];
 await call('qjl_push_finish',[third,lease.lease_token,'expired','PUSH_HTTP_410']);assert.equal((await call('qjl_push_state',['new-owner',hash])).active,false);
 await call('qjl_push_register',['boss',hash,sub]);await db.exec('update qjl_push_devices set last_test_at=null;');const fourth=await call('qjl_push_test',['boss',hash]);lease=(await db.query('select * from qjl_push_claim(20,$1)',[fourth])).rows[0];
 await db.query("update qjl_push_deliveries set lease_until=now()-interval '1 second' where id=$1",[fourth]);const recovered=(await db.query('select * from qjl_push_claim(20,$1)',[fourth])).rows[0];assert.notEqual(recovered.lease_token,lease.lease_token);assert.equal(await call('qjl_push_finish',[fourth,lease.lease_token,'accepted']),false);
 await call('qjl_push_unregister',['boss',hash]);assert.equal(await call('qjl_push_verify',[fourth,recovered.lease_token]),false);
 await db.exec('set role anon');await assert.rejects(()=>db.query('select * from qjl_push_devices'),/permission denied/);await assert.rejects(()=>call('qjl_push_state',['boss',hash]),/permission denied/);await db.exec('reset role');
 await db.exec('set role service_role');assert.equal((await call('qjl_push_state',['boss',hash])).active,false);await db.exec('reset role');
 await db.close();console.log('PASS PostgreSQL: rerunnable migration, 28/29/30/31-day schedules at 17:30 VN, no duplicate rounds, late registrations, ownership, test cooldown, leases/recovery/retry/ack, expiry cleanup and anon/service-role permissions.');
})().catch(e=>{console.error(e);process.exitCode=1;});
