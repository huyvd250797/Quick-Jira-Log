'use strict';
function repository(cfg,fetcher=fetch){
 return {async rpc(name,args={}){
  const response=await fetcher(cfg.dbUrl+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:cfg.dbKey,...(cfg.dbKey.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+cfg.dbKey}),'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(2000),redirect:'error'});
  const body=await response.json().catch(()=>({}));
  if(!response.ok){const known=['TEST_RATE_LIMIT','DEVICE_NOT_ACTIVE','DEVICE_LIMIT','CALENDAR_CONFLICT'].find(key=>String(body.message||'').includes(key));const error=Error(known||'PUSH_STORAGE_UNAVAILABLE');error.status=known==='TEST_RATE_LIMIT'?429:known?400:503;throw error;}
  return body;
 }};
}
module.exports={repository};
