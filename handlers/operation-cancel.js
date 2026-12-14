'use strict';
const {sendJson,readJson,assertSameOrigin,methodNotAllowed}=require('../lib/http');
const {getSession}=require('../lib/session');
module.exports=async(req,res)=>{if(req.method!=='POST')return methodNotAllowed(res,['POST']);if(!assertSameOrigin(req))return sendJson(res,403,{ok:false,error:'INVALID_ORIGIN'});const auth=getSession(req);if(!auth)return sendJson(res,401,{ok:false,error:'Vui lòng đăng nhập Jira.'});try{const body=await readJson(req,2048);const result=await require('../lib/operation-cancel').cancel(auth,String(body.requestId||''));return sendJson(res,200,{ok:true,...result});}catch(e){return sendJson(res,e.status||503,{ok:false,error:e.status?e.message:'Chưa gửi được tín hiệu ngưng. Các phần đã gửi cần kiểm tra Jira.'});}};
