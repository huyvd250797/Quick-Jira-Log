'use strict';
const webpush=require('web-push'),crypto=require('node:crypto');
const {subscription}=require('./config');
function transport(cfg,fetcher=fetch){return async(job)=>{
 const sub=subscription(job.subscription); // Validate persisted endpoints as well as API input.
 const ttl=Math.max(1,Math.min(21600,Math.floor((Date.parse(job.expires_at)-Date.now())/1000)));
 const details=webpush.generateRequestDetails(sub,JSON.stringify({...job.payload,id:job.id}),{TTL:ttl,urgency:'normal',topic:crypto.createHash('sha256').update(job.payload.tag).digest('base64url').slice(0,32),vapidDetails:{subject:cfg.subject,publicKey:cfg.publicKey,privateKey:cfg.privateKey}});
 const response=await fetcher(details.endpoint,{method:details.method,headers:details.headers,body:details.body,redirect:'error',signal:AbortSignal.timeout(5000)});
 await response.body?.cancel();
 return response.statusCode||response.status;
};}
async function dispatch(repo,send,id=null){
 const jobs=await repo.rpc('qjl_push_claim',{p_limit:20,p_id:id});const result={claimed:jobs.length,accepted:0,retry:0,expired:0,failed:0,skipped:0};
 // Four concurrent lanes, <=50s bounded network budget for a 20-device batch; every job is DB leased.
 let cursor=0;
 async function lane(){while(cursor<jobs.length){const job=jobs[cursor++];
  if(!await repo.rpc('qjl_push_verify',{p_id:job.id,p_token:job.lease_token})){result.skipped++;continue;}
  let outcome='retry',error='NETWORK_ERROR';
  try{const status=await send(job);outcome=status>=200&&status<300?'accepted':[404,410].includes(status)?'expired':status===429||status>=500?'retry':'failed';error=outcome==='accepted'?null:'PUSH_HTTP_'+status;}
  catch(e){if(e.message==='INVALID_SUBSCRIPTION'){outcome='failed';error='INVALID_SUBSCRIPTION';}}
  await repo.rpc('qjl_push_finish',{p_id:job.id,p_token:job.lease_token,p_result:outcome,p_error:error});result[outcome]++;
 }}
 const outcomes=await Promise.allSettled(Array.from({length:Math.min(4,jobs.length)},lane));
 if(outcomes.some(item=>item.status==='rejected'))throw Error('PUSH_STORAGE_UNAVAILABLE');
 return result;
}
module.exports={transport,dispatch};
