'use strict';
const crypto=require('node:crypto');
function config(env=process.env){
 const cfg={enabled:env.PUSH_REMINDERS_ENABLED==='true',dbUrl:env.SUPABASE_URL||'',dbKey:env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY||'',publicKey:env.VAPID_PUBLIC_KEY||'',privateKey:env.VAPID_PRIVATE_KEY||'',subject:env.VAPID_SUBJECT||'',origin:env.APP_PUBLIC_URL||'',cronSecret:env.PUSH_CRON_SECRET||''};
 try{
  const origin=new URL(cfg.origin),db=new URL(cfg.dbUrl);
  if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||db.protocol!=='https:'||db.username||db.password)throw Error();
  cfg.origin=origin.origin;cfg.dbUrl=db.origin;
  const ecdh=crypto.createECDH('prime256v1');ecdh.setPrivateKey(Buffer.from(cfg.privateKey,'base64url'));
  if(!ecdh.getPublicKey().equals(Buffer.from(cfg.publicKey,'base64url'))||!/^mailto:[^\s@]+@[^\s@]+$|^https:\/\//.test(cfg.subject)||cfg.cronSecret.length<32||!cfg.dbKey)throw Error();
  cfg.ready=true;
 }catch{cfg.ready=false;}
 return cfg;
}
function hashEndpoint(endpoint){return crypto.createHash('sha256').update(endpoint).digest('hex');}
function subscription(input){
 if(!input||typeof input.endpoint!=='string'||input.endpoint.length>4096)throw Error('INVALID_SUBSCRIPTION');
 const url=new URL(input.endpoint);
 const host=url.hostname.toLowerCase();
 const allowed=host==='fcm.googleapis.com'||host==='updates.push.services.mozilla.com'||host==='web.push.apple.com'||host.endsWith('.notify.windows.com');
 if(url.protocol!=='https:'||url.port&&url.port!=='443'||url.username||url.password||url.hash||!allowed)throw Error('INVALID_SUBSCRIPTION');
 for(const [name,size] of [['p256dh',65],['auth',16]]){
  const value=input.keys?.[name];if(typeof value!=='string'||!/^[-_A-Za-z0-9]+={0,2}$/.test(value)||Buffer.from(value,'base64url').length!==size)throw Error('INVALID_SUBSCRIPTION');
 }
 const point=Buffer.from(input.keys.p256dh,'base64url');
 try{crypto.ECDH.convertKey(point,'prime256v1');}catch{throw Error('INVALID_SUBSCRIPTION');}
 return {endpoint:input.endpoint,keys:{p256dh:input.keys.p256dh,auth:input.keys.auth}};
}
const H=require('../work-holidays');
function monthCloseDate(day){
 const start=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),1)).toISOString().slice(0,10);
 const end=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,0)).toISOString().slice(0,10);
 const close=H.lastWorkingDay(start,end);return close?new Date(close+'T00:00:00Z'):null;
}
function weekCloseDate(day){const start=new Date(day);start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);const end=new Date(start);end.setUTCDate(end.getUTCDate()+6);return H.lastWorkingDay(start.toISOString().slice(0,10),end.toISOString().slice(0,10));}
function nextOccurrence(now,mode,hour){
 if(!['daily','weekly','monthly'].includes(mode))throw Error('INVALID_SCHEDULE');
 const vn=new Date(now+7*3600000);
 for(let offset=0;offset<=3660;offset++){
  const day=new Date(Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate()+offset)),due=day.getTime()+hour*3600000;
  if(due<=now)continue;
  if(!H.isWorkingDay(day.toISOString().slice(0,10)))continue;
  if(mode==='weekly'&&day.toISOString().slice(0,10)!==weekCloseDate(day))continue;
  if(mode==='monthly'&&day.getTime()!==monthCloseDate(day)?.getTime())continue;
  return new Date(due).toISOString();
 }
 throw Error('INVALID_DATE');
}
function nextReminder(now=Date.now(),mode='daily'){return nextOccurrence(now,mode,10.5);}
function nextClosingReminder(now=Date.now()){return nextOccurrence(now,'monthly',14);}
function validCron(value,secret){const a=Buffer.from(String(value||'')),b=Buffer.from('Bearer '+secret);return secret.length>=32&&a.length===b.length&&crypto.timingSafeEqual(a,b);}
module.exports={config,subscription,hashEndpoint,nextReminder,nextClosingReminder,validCron};
