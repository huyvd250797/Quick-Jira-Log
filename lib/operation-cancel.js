'use strict';
const {sessionUserKey}=require('./app-cache');
const {getJson,setJson}=require('./redis-store');
const {normalizeRequestId}=require('./idempotency');
const {JiraError}=require('./jira');
const shared=require('./cancel-store');
const flags=new Map(),ttl=10*60*1000;
const key=(auth,id)=>'qjl:stop:'+sessionUserKey(auth)+':'+id;
function clean(){for(const [k,t]of flags)if(t<Date.now())flags.delete(k);while(flags.size>500)flags.delete(flags.keys().next().value);}
async function cancel(auth,id){if(!normalizeRequestId(id))throw new JiraError('Mã tác vụ không hợp lệ.',400);clean();const k=key(auth,id);flags.set(k,Date.now()+ttl);const saved=await setJson(k,true,ttl);if(saved.enabled)return {distributed:saved.stored};const db=await shared.rpc('qjl_operation_cancel',sessionUserKey(auth),id);return {distributed:db.enabled&&db.value};}
function watch(req,res,auth,id){let disconnected=false,last=0,pending=null,cached=false;const lost=()=>{if(!res.writableEnded)disconnected=true;};req.once?.('aborted',lost);res.once?.('close',lost);return async()=>{clean();if(disconnected||flags.has(key(auth,id)))throw new JiraError('Đã ngưng xử lý; các phần đã tạo trong lượt này được đối chiếu/hoàn tác theo cơ chế hiện có.',409,{cancelled:true},'OPERATION_CANCELLED');if(id){if(!pending)pending=getJson(key(auth,id)).then(async r=>{if(!r.enabled)r=await shared.rpc('qjl_operation_cancelled',sessionUserKey(auth),id);cached=r.value===true;last=Date.now();}).finally(()=>pending=null);await pending;}if(cached)throw new JiraError('Đã nhận yêu cầu ngưng xử lý.',409,{cancelled:true},'OPERATION_CANCELLED');};}
module.exports={cancel,watch};
