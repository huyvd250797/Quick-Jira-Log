'use strict';
const {getSession}=require('../lib/session'),{getMyself}=require('../lib/jira');
const {sendJson,readJson,methodNotAllowed}=require('../lib/http');
const {calendarConfig,isAdmin}=require('../lib/company-calendar'),{repository}=require('../lib/push/repository'),H=require('../lib/work-holidays');
function createHandler(deps={}){return async(req,res)=>{
 if(!['GET','POST'].includes(req.method))return methodNotAllowed(res,['GET','POST']);
 const session=(deps.getSession||getSession)(req),owner=String(session?.me?.name||session?.username||'').trim();
 if(!owner)return sendJson(res,401,{ok:false,error:'Vui lòng đăng nhập Jira.'});
 try{
  const repo=(deps.repository||repository)((deps.config||calendarConfig)());
  if(req.method==='GET')return sendJson(res,200,{ok:true,canEdit:isAdmin(owner),...await repo.rpc('qjl_calendar_read')});
  // Trust only the signed session, then revalidate Jira identity before a shared write.
  if(!isAdmin(owner))return sendJson(res,403,{ok:false,error:'Chỉ quản trị lịch công ty được phép cập nhật.'});
  const expected=process.env.APP_PUBLIC_URL;
  if(!expected||req.headers.origin!==new URL(expected).origin)return sendJson(res,403,{ok:false,error:'INVALID_ORIGIN'});
  const me=await (deps.getMyself||getMyself)(session);
  if(!isAdmin(me?.name)||String(me?.name).toLowerCase()!==owner.toLowerCase())return sendJson(res,403,{ok:false,error:'Không xác thực được quản trị Jira.'});
  const input=req.body===undefined?await readJson(req,8192):typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!input||JSON.stringify(input).length>8192||!H.valid(input.start)||!H.valid(input.end)||input.end<input.start||!['off','working','reset'].includes(input.kind)||!Number.isSafeInteger(input.revision)||input.revision<0||typeof input.note!=='string'||input.note.trim().length>160||(input.kind!=='reset'&&!input.note.trim()))return sendJson(res,400,{ok:false,error:'Ngày, loại điều chỉnh hoặc ghi chú không hợp lệ.'});
  const days=(Date.parse(input.end)-Date.parse(input.start))/86400000+1;
  if(days>366)return sendJson(res,400,{ok:false,error:'Mỗi lần tối đa 366 ngày.'});
  const result=await repo.rpc('qjl_calendar_save',{p_start:input.start,p_end:input.end,p_kind:input.kind,p_note:input.note.trim(),p_actor:me.name,p_revision:input.revision});
  return sendJson(res,200,{ok:true,canEdit:true,...result});
 }catch(e){const conflict=/CALENDAR_CONFLICT/.test(e.message);return sendJson(res,conflict?409:503,{ok:false,error:conflict?'Lịch đã được cập nhật ở nơi khác. Tải lại trước khi lưu.':'Chưa kết nối được lịch công ty. Kiểm tra Supabase và migration 008.'});}
};}
module.exports=createHandler();module.exports.createHandler=createHandler;
