'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),webpush=require('web-push'),ece=require('http_ece');
const {config,subscription,hashEndpoint,nextReminder,nextClosingReminder,validCron}=require('../lib/push/config');const {transport,dispatch}=require('../lib/push/dispatch');const {createHandler}=require('../handlers/push');
(async()=>{
 const keys=webpush.generateVAPIDKeys(),receiver=crypto.createECDH('prime256v1');receiver.generateKeys();const auth=crypto.randomBytes(16);
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:receiver.getPublicKey().toString('base64url'),auth:auth.toString('base64url')}};
 const env={PUSH_REMINDERS_ENABLED:'true',APP_PUBLIC_URL:'https://app.example',SUPABASE_URL:'https://db.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'server-secret',VAPID_SUBJECT:'mailto:boss@example.com',VAPID_PUBLIC_KEY:keys.publicKey,VAPID_PRIVATE_KEY:keys.privateKey,PUSH_CRON_SECRET:'a'.repeat(40)};
 const cfg=config(env);assert(cfg.ready);assert(!config({...env,VAPID_PRIVATE_KEY:crypto.randomBytes(32).toString('base64url')}).ready);assert(!config({...env,APP_PUBLIC_URL:'http://localhost'}).ready);
 assert.equal(subscription(sub).endpoint,sub.endpoint);assert.equal(hashEndpoint(sub.endpoint).length,64);
 for(const endpoint of ['http://fcm.googleapis.com/x','https://127.0.0.1/x','https://fcm.googleapis.com.evil.example/x','https://user@fcm.googleapis.com/x','https://fcm.googleapis.com:444/x','https://app.example/api'])assert.throws(()=>subscription({...sub,endpoint}));
 assert.throws(()=>subscription({...sub,keys:{...sub.keys,auth:'invalid'}}));
 assert.equal(nextReminder(Date.parse('2028-02-01T00:00:00Z'),'monthly'),'2028-02-29T10:30:00.000Z');
 assert.equal(nextReminder(Date.parse('2026-11-30T10:29:59Z'),'monthly'),'2026-11-30T10:30:00.000Z');assert.equal(nextReminder(Date.parse('2026-11-30T10:30:00Z'),'monthly'),'2026-12-31T10:30:00.000Z');
 assert.equal(nextReminder(Date.parse('2026-12-31T10:30:00Z'),'monthly'),'2027-01-29T10:30:00.000Z');
 assert.equal(nextReminder(Date.parse('2026-05-01T00:00Z'),'monthly'),'2026-05-29T10:30:00.000Z');
 assert.equal(nextClosingReminder(Date.parse('2026-05-29T10:30Z')),'2026-05-29T14:00:00.000Z');
 assert.equal(nextClosingReminder(Date.parse('2026-05-29T14:00Z')),'2026-06-30T14:00:00.000Z');
 assert.equal(nextReminder(Date.parse('2026-05-30T00:00Z'),'daily'),'2026-06-01T10:30:00.000Z');
 assert(validCron('Bearer '+env.PUSH_CRON_SECRET,env.PUSH_CRON_SECRET));assert(!validCron('Bearer wrong',env.PUSH_CRON_SECRET));
 let network=0;
 const payload={title:'Nhắc logwork',body:'Kiểm tra logwork',month:'2026-11',tag:'qjl-logwork-2026-11'};
 const job={id:crypto.randomUUID(),lease_token:crypto.randomUUID(),subscription:sub,payload,expires_at:new Date(Date.now()+60000).toISOString()};
 const send=transport(cfg,async(url,request)=>{network++;assert.equal(url,sub.endpoint);assert.equal(request.redirect,'error');assert(request.headers.Authorization||request.headers.authorization);
  assert(!request.body.includes(Buffer.from('Nhắc logwork')),'Payload must be encrypted');
  const decrypted=ece.decrypt(request.body,{version:'aes128gcm',privateKey:receiver,authSecret:auth});assert.equal(JSON.parse(decrypted.toString()).title,payload.title);
  return {status:201,body:null};});assert.equal(await send(job),201);assert.equal(network,1);
 const results=[];const jobs=[201,410,429,503,403].map((status,i)=>({...job,id:String(i),status}));
 const repo={rpc:async(name,args)=>{if(name==='qjl_push_claim')return jobs;if(name==='qjl_push_verify')return true;if(name==='qjl_push_finish'){results.push(args);return true;}throw Error(name);}};
 const stats=await dispatch(repo,async j=>j.status);assert.deepEqual([stats.accepted,stats.expired,stats.retry,stats.failed],[1,1,2,1]);assert.equal(results.length,5);assert(!results.some(x=>String(x.p_error).includes(sub.endpoint)));
 for(const key of ['sb_secret_new-key','legacy-jwt-key']){
  const repo=require('../lib/push/repository').repository({...cfg,dbKey:key},async(_url,req)=>{assert.equal(req.headers.apikey,key);assert.equal(req.headers.Authorization,key.startsWith('sb_secret_')?undefined:'Bearer '+key);assert.equal(req.redirect,'error');return {ok:true,json:async()=>true};});assert(await repo.rpc('qjl_push_verify',{}));
 }
 const calls=[];const deps={config:()=>cfg,getSession:req=>req.headers.cookie?{username:'Boss'}:null,hit:async()=>({allowed:true}),repository:()=>({rpc:async(name,args)=>{calls.push({name,args});if(name==='qjl_calendar_read')return {schemaVersion:1,overrides:[]};if(name==='qjl_push_state')return {active:false,schedule:'daily',scheduleVersion:5};if(name==='qjl_push_prepare')return 0;if(name==='qjl_push_claim')return [];return {active:true};}}),transport:()=>async()=>201};
 const handler=createHandler(deps);
 async function request(action,{method=action==='push-config'?'GET':'POST',origin=cfg.origin,cookie='signed',authorization,body={subscription:sub,endpoint:sub.endpoint}}={}){
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(s){this.data=JSON.parse(s);}};await handler({method,query:{action},headers:{origin,cookie,authorization},body},res);return res;
 }
 assert.equal((await request('push-config',{cookie:null})).statusCode,401);assert.equal((await request('push-subscribe',{origin:'https://evil.example'})).statusCode,403);
 const configRes=await request('push-config');assert(configRes.data.configured);assert.equal(configRes.data.schedule.time,'17:30');assert(!JSON.stringify(configRes.data).includes(keys.privateKey));
 assert.equal((await request('push-subscribe')).statusCode,200);assert.equal(calls.at(-1).args.p_owner,'boss');
 assert.equal(calls.at(-1).args.p_schedule,'daily');assert.equal(calls.at(-1).name,'qjl_push_register_v2');
 for(const mode of ['daily','weekly','monthly']){assert.equal((await request('push-schedule',{body:{endpoint:sub.endpoint,schedule:mode}})).statusCode,200);assert.equal(calls.at(-1).args.p_schedule,mode);}
 assert.equal((await request('push-schedule',{body:{endpoint:sub.endpoint,schedule:'all'}})).statusCode,400);
 assert.equal((await request('push-schedule',{origin:'https://evil.example',body:{endpoint:sub.endpoint,schedule:'daily'}})).statusCode,403);
 assert.equal(nextReminder(Date.parse('2027-04-29T10:29:00Z'),'daily'),'2027-04-29T10:30:00.000Z');
 assert.equal(nextReminder(Date.parse('2027-04-30T10:30:00Z'),'weekly'),'2027-05-07T10:30:00.000Z');
 assert.equal(nextReminder(Date.parse('2026-12-31T17:01:00Z'),'daily'),'2027-01-04T10:30:00.000Z');
 const old=calls.length;assert.equal((await request('push-subscribe',{body:{subscription:{...sub,endpoint:'https://127.0.0.1/x'}}})).statusCode,400);assert.equal(calls.length,old);
 assert.equal((await request('push-dispatch',{authorization:'Bearer wrong'})).statusCode,401);
 assert.equal((await request('push-dispatch',{cookie:null,authorization:'Bearer '+cfg.cronSecret,body:{now:'2099-01-01'}})).statusCode,200);assert.equal(calls.find(x=>x.name==='qjl_push_prepare').args,undefined,'Cron cannot supply its own date');
 assert.equal((await request('push-test',{method:'GET'})).statusCode,405);
 console.log('PASS Web Push: validated configuration/endpoints/keys, encrypted payload decrypts correctly, delivery result classification, calendar boundaries, authenticated owner-scoped APIs/CSRF, cron secret and no client date override.');
})().catch(e=>{console.error(e);process.exitCode=1;});
