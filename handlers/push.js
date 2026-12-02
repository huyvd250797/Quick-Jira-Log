'use strict';
const {sendJson,readJson,methodNotAllowed}=require('../lib/http');
const {getSession}=require('../lib/session');
const {hit}=require('../lib/rate-limit');
const {config,subscription,hashEndpoint,nextReminder,nextClosingReminder,validCron}=require('../lib/push/config');
const {repository}=require('../lib/push/repository');
const {dispatch,transport}=require('../lib/push/dispatch');
async function body(req){
 if(Number(req.headers['content-length']||0)>8192)throw Error('INVALID_SUBSCRIPTION');
 const value=req.body===undefined?await readJson(req,8192):typeof req.body==='string'?JSON.parse(req.body):req.body;
 if(!value||typeof value!=='object'||Array.isArray(value)||JSON.stringify(value).length>8192)throw Error('INVALID_SUBSCRIPTION');return value;
}
function schedule(value='daily'){if(!['daily','weekly','monthly'].includes(value))throw Error('INVALID_SCHEDULE');return value;}
function createHandler(deps={}){return async(req,res)=>{
 const cfg=(deps.config||config)(),action=req.query.action;
 if(req.method!==(action==='push-config'?'GET':'POST'))return methodNotAllowed(res,[action==='push-config'?'GET':'POST']);
 if(action==='push-dispatch'){
  if(!validCron(req.headers.authorization,cfg.cronSecret))return sendJson(res,401,{ok:false,error:'UNAUTHORIZED'});
  if(!cfg.enabled)return sendJson(res,200,{ok:true,enabled:false});
  if(!cfg.ready)return sendJson(res,503,{ok:false,error:'Chưa cấu hình đầy đủ dịch vụ thông báo.'});
  try{const repo=(deps.repository||repository)(cfg);const created=await repo.rpc('qjl_push_prepare');return sendJson(res,200,{ok:true,created,...await dispatch(repo,(deps.transport||transport)(cfg))});}
  catch{return sendJson(res,503,{ok:false,error:'Chưa xử lý được đợt nhắc. Tác vụ định kỳ sẽ thử lại.'});}
 }
 const auth=(deps.getSession||getSession)(req),owner=String(auth?.me?.name||auth?.username||'').trim().toLowerCase();
 if(!owner)return sendJson(res,401,{ok:false,error:'Vui lòng đăng nhập Jira để cấu hình nhận thông báo.'});
 if(req.method==='POST'&&req.headers.origin!==cfg.origin)return sendJson(res,403,{ok:false,error:'INVALID_ORIGIN'});
 try{
  if(action==='push-config'){
   let storageReady=false,calendarData=null;if(cfg.ready)try{const state=await (deps.repository||repository)(cfg).rpc('qjl_push_state',{p_owner:owner,p_hash:'0'.repeat(64)});storageReady=state?.scheduleVersion===5;if(storageReady){calendarData=await (deps.repository||repository)(cfg).rpc('qjl_calendar_read');storageReady=calendarData?.schemaVersion===1;}}catch{}
   return sendJson(res,200,{ok:true,configured:cfg.ready&&storageReady,enabled:cfg.enabled,publicKey:cfg.ready?cfg.publicKey:null,schedule:{time:'17:30',timezone:'Asia/Ho_Chi_Minh',default:'daily',options:['daily','weekly','monthly'],nextAt:storageReady?require('../lib/work-holidays').withOverrides(calendarData.overrides,()=>nextReminder()):null,monthEnd:{time:'21:00',calendar:'last-working-day',appliesTo:'all-enabled-devices',nextAt:storageReady?require('../lib/work-holidays').withOverrides(calendarData.overrides,()=>nextClosingReminder()):null}},reason:!cfg.ready?'Server chưa cấu hình dịch vụ Web Push.':!storageReady?'Chưa kết nối được dữ liệu thiết bị. Cần kiểm tra Supabase và chạy migration 008 cho lịch làm việc công ty.':!cfg.enabled?'Lịch nhắc đang được quản trị tắt.':''});
  }
  if(!cfg.ready)return sendJson(res,503,{ok:false,error:'Server chưa cấu hình dịch vụ thông báo.'});
  if(!cfg.enabled&&action!=='push-unsubscribe'&&action!=='push-device-status')return sendJson(res,503,{ok:false,error:'Lịch nhắc đang được quản trị tắt.'});
  const limited=await (deps.hit||hit)(req,'push-device',owner,{limit:30,windowMs:60000});if(!limited.allowed)return sendJson(res,429,{ok:false,error:'Vui lòng chờ trước khi thao tác tiếp.'});
  const input=await body(req),repo=(deps.repository||repository)(cfg);
  if(action==='push-subscribe'){
   const sub=subscription(input.subscription);await repo.rpc('qjl_push_register_v2',{p_owner:owner,p_hash:hashEndpoint(sub.endpoint),p_subscription:sub,p_schedule:schedule(input.schedule)});return sendJson(res,200,{ok:true,active:true});
  }
  if(typeof input.endpoint!=='string'||input.endpoint.length>4096||!input.endpoint)throw Error('INVALID_SUBSCRIPTION');
  const hash=hashEndpoint(input.endpoint),args={p_owner:owner,p_hash:hash};
  if(action==='push-unsubscribe')return sendJson(res,200,{ok:true,...await repo.rpc('qjl_push_unregister',args)});
  if(action==='push-device-status')return sendJson(res,200,{ok:true,...await repo.rpc('qjl_push_state',args)});
  if(action==='push-schedule')return sendJson(res,200,{ok:true,...await repo.rpc('qjl_push_schedule',{...args,p_schedule:schedule(input.schedule)})});
  if(action==='push-test'){
   const id=await repo.rpc('qjl_push_test',args);const stats=await dispatch(repo,(deps.transport||transport)(cfg),id);
   return sendJson(res,200,{ok:true,...stats,message:stats.accepted?'Đã chuyển thông báo thử tới dịch vụ push. Kiểm tra thông báo trên thiết bị.':'Đã tạo đợt thử; xem trạng thái gửi và kiểm tra lại sau.'});
  }
  return sendJson(res,404,{ok:false,error:'API_NOT_FOUND'});
 }catch(e){return sendJson(res,e.status||400,{ok:false,error:e.message==='INVALID_SCHEDULE'?'Lịch nhắc không hợp lệ.':e.message==='TEST_RATE_LIMIT'?'Mỗi thiết bị chỉ gửi thử một lần trong 60 giây.':e.message==='DEVICE_LIMIT'?'Tài khoản đã đạt giới hạn 20 thiết bị.':e.message==='DEVICE_NOT_ACTIVE'?'Thiết bị chưa bật nhận thông báo.':e.message==='PUSH_STORAGE_UNAVAILABLE'?'Chưa kết nối được dịch vụ lưu thiết bị.':'Không xử lý được đăng ký thông báo. Hãy kiểm tra quyền và thử lại.'});}
};}
module.exports=createHandler();module.exports.createHandler=createHandler;
