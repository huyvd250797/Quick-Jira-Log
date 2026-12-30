'use strict';
const C=require('../lib/seasonal-calendar');
const {getSession}=require('../lib/session'),{getMyself}=require('../lib/jira'),{sendJson,readJson,methodNotAllowed}=require('../lib/http');
const {calendarConfig}=require('../lib/company-calendar'),{repository}=require('../lib/push/repository');
const admin=name=>String(name||'').trim().toLowerCase()==='huyvd';
function validate(value){
 if(!value||(value.applyShared!==undefined&&typeof value.applyShared!=='boolean')||(value.fallback!==undefined&&!['default','plain'].includes(value.fallback))||!Array.isArray(value.order)||value.order.length!==C.ids.length||new Set(value.order).size!==C.ids.length||value.order.some(id=>!C.ids.includes(id)))throw Error('INVALID');
 for(const id of C.ids){const r=value.rules?.[id];if(!r||typeof r.enabled!=='boolean'||(r.schedule!==null&&!C.validSchedule(r.schedule)))throw Error('INVALID');
 if(r.schedule&&['startTime','endTime'].some(k=>r.schedule[k]!==undefined&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.schedule[k])))throw Error('INVALID');
 if(r.schedule&&r.schedule.start===r.schedule.end&&(r.schedule.startTime||'00:00')>(r.schedule.endTime||'23:59'))throw Error('INVALID');
 }
 return {applyShared:value.applyShared!==false,fallback:'plain',order:[...value.order],rules:Object.fromEntries(C.ids.map(id=>[id,{enabled:value.rules[id].enabled,schedule:value.rules[id].schedule}]))};
}
function createHandler(deps={}){return async(req,res)=>{
 if(!['GET','POST'].includes(req.method))return methodNotAllowed(res,['GET','POST']);
 const session=(deps.getSession||getSession)(req),owner=session?.me?.name||session?.username;
 if(!owner)return sendJson(res,401,{ok:false,error:'Vui lòng đăng nhập Jira.'});
 try{
 const repo=(deps.repository||repository)((deps.config||calendarConfig)());
 if(req.method==='GET')return sendJson(res,200,{ok:true,canEdit:admin(owner),...await repo.rpc('qjl_theme_calendar_read')});
 if(!admin(owner))return sendJson(res,403,{ok:false,error:'Chỉ HuyVD được cấu hình lịch chủ đề chung.'});
 if(!process.env.APP_PUBLIC_URL||req.headers.origin!==new URL(process.env.APP_PUBLIC_URL).origin)return sendJson(res,403,{ok:false,error:'INVALID_ORIGIN'});
 const me=await(deps.getMyself||getMyself)(session);if(!admin(me?.name))return sendJson(res,403,{ok:false,error:'Không xác minh được tài khoản HuyVD.'});
 const input=req.body===undefined?await readJson(req,32768):typeof req.body==='string'?JSON.parse(req.body):req.body;
 if(JSON.stringify(input).length>32768)throw Error('INVALID');
 if(!Number.isSafeInteger(input?.revision)||input.revision<0)throw Error('INVALID');
 const config=validate(input.config);
 return sendJson(res,200,{ok:true,canEdit:true,...await repo.rpc('qjl_theme_calendar_save',{p_config:config,p_actor:me.name,p_revision:input.revision})});
 }catch(e){return sendJson(res,e.message==='INVALID'?400:/CALENDAR_CONFLICT/.test(e.message)?409:503,{ok:false,error:e.message==='INVALID'?'Khoảng ngày, giờ hoặc chủ đề không hợp lệ.':/CALENDAR_CONFLICT/.test(e.message)?'Lịch chung đã đổi. Đóng và mở lại để tải phiên bản mới.':'Chưa đồng bộ được lịch chủ đề chung. Kiểm tra Supabase và migration 010.'});}
};}
module.exports=createHandler();module.exports.createHandler=createHandler;module.exports.validate=validate;
