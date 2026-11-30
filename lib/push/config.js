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
function nextReminder(now=Date.now(),mode='daily'){
 if(!['daily','weekly','monthly'].includes(mode))throw Error('INVALID_SCHEDULE');
 const vn=new Date(now+7*3600000);
 for(let offset=0;offset<=370;offset++){
  const day=new Date(Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate()+offset));
  const due=day.getTime()+10.5*3600000;
  if(due<=now)continue;
  if(mode==='weekly'&&day.getUTCDay()!==5)continue;
  if(mode==='monthly'&&new Date(day.getTime()+86400000).getUTCDate()!==1)continue;
  return new Date(due).toISOString();
 }
 throw Error('INVALID_DATE');
}
function validCron(value,secret){const a=Buffer.from(String(value||'')),b=Buffer.from('Bearer '+secret);return secret.length>=32&&a.length===b.length&&crypto.timingSafeEqual(a,b);}
module.exports={config,subscription,hashEndpoint,nextReminder,validCron};
