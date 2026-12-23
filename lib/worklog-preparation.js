'use strict';
// An authenticated, short-lived preparation receipt. It carries only read-only
// discovery results; credentials never enter the receipt.
const crypto=require('node:crypto'),zlib=require('node:zlib');
const {sessionUserKey}=require('./app-cache');
const {normalizeRequestId}=require('./idempotency');
const {JiraError}=require('./jira');
const TTL=10*60*1000;
function key(){const s=String(process.env.APP_SESSION_SECRET||'');if(s.length<32)throw new JiraError('Thiếu cấu hình phiên làm việc.',503);return s;}
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
function digest(body){const {operationPhase,preparationToken,...payload}=body;return crypto.createHash('sha256').update(JSON.stringify(canonical(payload))).digest('hex');}
function fail(){throw new JiraError('Kế hoạch chuẩn bị đã hết hạn hoặc không khớp. Hãy tạo lại lượt logwork.',409,{},'PREPARATION_INVALID');}
function compactIssue(issue){return {key:issue.key,fields:{project:issue.fields?.project,summary:issue.fields?.summary,status:issue.fields?.status,issuetype:issue.fields?.issuetype}};}
function compactGuard(guard){return {occupied:guard.occupied,issueKeys:guard.issueKeys,checkedWorklogs:guard.checkedWorklogs,sources:guard.sources};}
function issue(action,id,body,auth,context){
 if(!normalizeRequestId(id))throw new JiraError('Thiếu mã lượt logwork.',400);
 const now=Date.now();
 const payload={action,id,owner:sessionUserKey(auth),hash:digest(body),at:now,exp:now+TTL,context};
 const raw=Buffer.from(JSON.stringify(payload));
 if(raw.length>512*1024)throw new JiraError('Kế hoạch quá lớn. Vui lòng chia thành các lượt nhỏ hơn.',413);
 const encoded=zlib.deflateRawSync(raw).toString('base64url');
 return encoded+'.'+crypto.createHmac('sha256',key()).update(encoded).digest('base64url');
}
function verify(token,action,id,body,auth){
 if(typeof token!=='string'||token.length>256*1024)fail();
 const parts=token.split('.');if(parts.length!==2)fail();
 const mac=crypto.createHmac('sha256',key()).update(parts[0]).digest(),given=Buffer.from(parts[1],'base64url');
 if(mac.length!==given.length||!crypto.timingSafeEqual(mac,given))fail();
 let receipt;try{receipt=JSON.parse(zlib.inflateRawSync(Buffer.from(parts[0],'base64url'),{maxOutputLength:512*1024}));}catch{fail();}
 if(receipt.action!==action||receipt.id!==id||receipt.owner!==sessionUserKey(auth)||receipt.hash!==digest(body)||!(Date.now()<receipt.exp)||receipt.at>Date.now()+1000)fail();
 return {...receipt.context,at:receipt.at};
}
function configure(req,res,body,auth,perf,action,id,report){
 const phase=body.operationPhase;
 if(req.headers['x-qjl-worklog-phase']&&req.headers['x-qjl-worklog-phase']!==phase)throw new JiraError('Giai đoạn yêu cầu không khớp.',400);
 if(phase===undefined){perf.report=report;perf.checkCancelled=require('./operation-cancel').watch(req,res,auth,id);return;}
 if(phase!=='prepare'&&phase!=='commit')throw new JiraError('Giai đoạn logwork không hợp lệ.',400);
 perf.prepareOnly=phase==='prepare';
 if(perf.prepareOnly){perf.report=(p,label)=>report(Math.min(79,Math.round(p*79/40)),label);perf.checkCancelled=async()=>{};}
 else{
  perf.prepared=verify(body.preparationToken,action,id,body,auth);
  // The browser locks Stop BEFORE sending this explicit commit. Disconnecting
  // after that point must not turn a confirmed write into a cancellation.
  perf.checkCancelled=async()=>{};
  perf.report=(p,label)=>report(p<40?80:p<=80?80+(p-40)*14/40:p<90?94:p<98?95:99,label);
 }
}
module.exports={issue,verify,configure,compactIssue,compactGuard};
