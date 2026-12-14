'use strict';
const {calendarConfig}=require('./company-calendar');
let unavailableUntil=0;
async function rpc(name,owner,id){let cfg;try{cfg=calendarConfig();}catch{return {enabled:false};}if(Date.now()<unavailableUntil)return {enabled:false};
 try{const response=await fetch(cfg.dbUrl+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:cfg.dbKey,...(cfg.dbKey.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+cfg.dbKey}),'Content-Type':'application/json'},body:JSON.stringify({p_owner_hash:owner,p_request_id:id}),signal:AbortSignal.timeout(2000),redirect:'error'});if(!response.ok){unavailableUntil=Date.now()+30000;return {enabled:false};}const value=await response.json();if(typeof value!=='boolean')return {enabled:false};return {enabled:true,value};}catch{unavailableUntil=Date.now()+30000;return {enabled:false};}}
module.exports={rpc};
