'use strict';
const {sendJson,methodNotAllowed}=require('../lib/http');
const {getSession,clearSessionCookie}=require('../lib/session');
const {withJiraReadScope,currentJiraReadScope}=require('../lib/jira-read-scope');
const {jiraFetch,JiraError,getMyself,getIssuesByKeys}=require('../lib/jira');
const {resolveSubtaskTypeField,readSubtaskType}=require('../lib/subtask-type');
const {authorMatches,parseJiraStartedAtWorkTimezone,minuteToHHMM}=require('../lib/scheduler');
const {validDate,shiftDate}=require('../lib/ui-tools');
const {readLabel}=require('../lib/worklog-label');
const {enrichHistory}=require('../lib/worklogpro');
const attributeCache=new Map();
const perfKey=Symbol('summary-performance');
function respond(res,status,data){
 const perf=res[perfKey];
 return sendJson(res,status,{...data,...(perf?{performance:{totalMs:Date.now()-perf.started,upstreamCalls:perf.calls,upstreamMs:perf.upstreamMs}}:{})});
}
const dayCount=(a,b)=>(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000;
const bad=message=>{throw new JiraError(message,502,null,'SUMMARY_INCOMPLETE_PAGE');};
function validatePage(d,start,size,field){
 if(!Array.isArray(d?.[field])||!Number.isSafeInteger(d.total)||d.total<0||Number(d.startAt)!==start||d[field].length>size||(!d[field].length&&start<d.total))bad('Jira trả thiếu hoặc sai trang dữ liệu. Chưa xác nhận hoàn tất.');
}
async function read(req,res,session){
 const q=req.query||{},from=String(q.from||''),to=String(q.to||''),phase=String(q.phase||'timesheet');
 const start=Number(q.startAt||0),size=Number(q.pageSize||100),key=String(q.key||'').toUpperCase();
 if(!validDate(from)||!validDate(to)||to<from||dayCount(from,to)>30||!['timesheet','date','any-date','recent','logs','metadata','overtime'].includes(phase)||!Number.isSafeInteger(start)||start<0||![1,10,25,50,100].includes(size)||phase==='logs'&&!/^[A-Z][A-Z0-9_]*-\d+$/.test(key))throw new JiraError('Phạm vi hoặc trang tổng hợp không hợp lệ.',400);
 const me=session.me||await getMyself(session);

 if(phase==='metadata'){
  const keys=String(q.keys||'').split(',');
  if(!keys.length||keys.length>100||keys.some(k=>!/^[A-Z][A-Z0-9_]*-\d+$/.test(k)))throw new JiraError('Danh sách task không hợp lệ.',400);
  const field=await resolveSubtaskTypeField(session);
  const rows=await getIssuesByKeys(keys,session,{extraFields:['issuetype',...(field.ok?[field.id]:[])]});
  return respond(res,200,{ok:true,issues:rows.map(i=>({key:i.key,project:i.fields?.project?.key||i.key.split('-')[0],summary:i.fields?.summary||'',issueType:i.fields?.issuetype?.name||'',issueTypeId:i.fields?.issuetype?.id||'',isSubtask:typeof i.fields?.issuetype?.subtask==='boolean'?i.fields.issuetype.subtask:null,...readSubtaskType(i,field)}))});
 }
 if(phase==='overtime'){
  const ids=String(q.ids||'').split(',');
  if(ids.length>25||ids.some(id=>!/^\d+$/.test(id)))throw new JiraError('Danh sách worklog không hợp lệ.',400);
  const cacheKey=require('../lib/app-cache').sessionUserKey(session),cached=attributeCache.get(cacheKey);
  let attribute=cached?.until>Date.now()?cached.value:null;
  if(!attribute){try{attribute=await require('../lib/worklogpro').getOvertimeAttribute(session,{timeoutMs:2000});if(attribute){if(attributeCache.size>=100)attributeCache.delete(attributeCache.keys().next().value);attributeCache.set(cacheKey,{value:attribute,until:Date.now()+30000});}}catch(e){if(e.status===401)throw e;}}
  return respond(res,200,{ok:true,...await require('../lib/stats-overtime').readStatsOvertime(ids,session,'auto',{attribute})});
 }
 if(phase==='timesheet'){
   const d=await require('../lib/stats-timesheet').page({from,to,author:me.name,project:'',all:false},session,{timeoutMs:20000,tolerateMetadata:true});
   if(!d.supported)return respond(res,200,{ok:true,supported:false,reason:d.reason});
   const items=d.issues.flatMap(i=>i.worklogs.items.map(w=>{const t=parseJiraStartedAtWorkTimezone(w.start);return {
    id:w.id,key:i.key,project:i.project,summary:i.summary,issueType:i.issueType,issueTypeId:i.issueTypeId,isSubtask:i.isSubtask,
    subtaskType:i.subtaskType,subtaskTypeId:i.subtaskTypeId,subtaskTypeFieldId:i.subtaskTypeFieldId,subtaskTypeKnown:i.subtaskTypeKnown,
    date:w.date,start:minuteToHHMM(t.minute),end:minuteToHHMM(t.minute+Math.ceil(w.seconds/60)),
    minutes:Math.ceil(w.seconds/60),timeSpentSeconds:w.seconds,started:w.start,description:w.description,
    overtime:w.overtime,overtimeKnown:w.overtimeKnown,overtimeSource:w.overtimeKnown?'worklogpro-timesheet':''};}));
   const unknown=items.filter(i=>!i.overtimeKnown);
   if(unknown.length&&Date.now()<(currentJiraReadScope()?.deadline||0)-5000)await enrichHistory(unknown,session);
   // Missing OT is classification uncertainty, never a reason to rescan all history.
   return respond(res,200,{ok:true,supported:true,items,sourceDetails:{subtaskTypeUnavailable:items.filter(i=>i.isSubtask!==false&&!i.subtaskTypeKnown).length}});
 }
 if(phase!=='logs'){
   const jql=phase==='recent'?'worklogAuthor = currentUser() AND updated >= -1d ORDER BY id ASC':
    (phase==='any-date'?'':'worklogAuthor = currentUser() AND ')+`worklogDate >= "${shiftDate(from,-1)}" AND worklogDate <= "${shiftDate(to,1)}" ORDER BY id ASC`;
   const body={jql,startAt:start,maxResults:size,fields:['key']};
   let r=await jiraFetch('/rest/api/2/search',{method:'POST',body,timeoutMs:12000},session);
   if([400,403,404,405].includes(r.response.status))r=await jiraFetch('/rest/api/2/search?'+new URLSearchParams({...body,fields:'key'}),{timeoutMs:12000},session);
   if(!r.response.ok)throw new JiraError('Không tìm được trang task (HTTP '+r.response.status+').',r.response.status,null,r.response.status===403?'SUMMARY_PERMISSION':'SUMMARY_SEARCH');
   validatePage(r.data,start,size,'issues');
   const keys=r.data.issues.map(i=>String(i.key||''));
   if(keys.some(k=>! /^[A-Z][A-Z0-9_]*-\d+$/.test(k))||new Set(keys).size!==keys.length)bad('Trang task có mã sai hoặc trùng.');
   const next=start+keys.length;
   return respond(res,200,{ok:true,keys,total:r.data.total,nextStartAt:next,hasMore:next<r.data.total});
 }
 const r=await jiraFetch('/rest/api/2/issue/'+encodeURIComponent(key)+'/worklog?'+new URLSearchParams({startAt:start,maxResults:size}),{timeoutMs:12000},session);
 if(!r.response.ok)throw new JiraError('Không đọc được worklog của '+key+' (HTTP '+r.response.status+').',r.response.status,null,r.response.status===403?'SUMMARY_PERMISSION':'SUMMARY_WORKLOG');
 validatePage(r.data,start,size,'worklogs');
 let field,issue,metadataError='';
 try{
   if(q.raw==='1')throw Error('Metadata đọc theo nhóm');
   field=await resolveSubtaskTypeField(session);
   const rows=await getIssuesByKeys([key],session,{extraFields:['issuetype',...(field.ok?[field.id]:[])]});
   issue=rows.find(x=>x.key===key);
   if(!issue)metadataError='Chưa có thông tin task '+key;
 }catch(e){if(e.status===401||currentJiraReadScope()?.signal?.aborted)throw e;metadataError='Chưa đọc được phân loại task '+key;}
 const items=[],ids=new Set();
 for(const w of r.data.worklogs){
   if(!/^\d+$/.test(String(w.id||''))||ids.has(String(w.id)))bad('Trang worklog có ID sai hoặc trùng.');
   ids.add(String(w.id));
   if(!authorMatches(w,me))continue;
   const t=parseJiraStartedAtWorkTimezone(w.started),seconds=Number(w.timeSpentSeconds);
   if(!t||!Number.isFinite(seconds)||seconds<=0)bad('Worklog có ngày hoặc thời lượng không hợp lệ.');
   if(q.raw!=='1'&&(t.date<from||t.date>to))continue;
   items.push({id:String(w.id),key,project:issue?.fields?.project?.key||key.split('-')[0],summary:issue?.fields?.summary||'',
    status:issue?.fields?.status?.name||'',issueType:issue?.fields?.issuetype?.name||'',issueTypeId:issue?.fields?.issuetype?.id||'',
    isSubtask:typeof issue?.fields?.issuetype?.subtask==='boolean'?issue.fields.issuetype.subtask:null,...readSubtaskType(issue,field),
    date:t.date,start:minuteToHHMM(t.minute),end:minuteToHHMM(t.minute+Math.ceil(seconds/60)),minutes:Math.ceil(seconds/60),timeSpentSeconds:seconds,
    started:w.started,description:readLabel(w.comment).description,overtime:false,overtimeKnown:false});
 }
 if(q.raw!=='1'&&Date.now()<(currentJiraReadScope()?.deadline||0)-5000)await enrichHistory(items,session);
 const next=start+r.data.worklogs.length;
 return respond(res,200,{ok:true,items,ids:[...ids],total:r.data.total,nextStartAt:next,hasMore:next<r.data.total,
   sourceDetails:{...(metadataError?{metadataError,metadataMissingKeys:[key]}:{}),subtaskTypeUnavailable:items.filter(i=>i.isSubtask!==false&&!i.subtaskTypeKnown).length}});
}
module.exports=async(req,res)=>{
 if(req.method!=='GET')return methodNotAllowed(res,['GET']);
 const session=getSession(req);if(!session)return respond(res,401,{ok:false,error:'Vui lòng đăng nhập Jira.'});
 const signal=currentJiraReadScope()?.signal;
 const metrics={started:Date.now(),calls:0,upstreamMs:0};res[perfKey]=metrics;
 try{return await withJiraReadScope(()=>read(req,res,session),{signal,deadline:Date.now()+28000,maxAttempts:1,metrics});}
 catch(e){if(e.status===401)res.setHeader('Set-Cookie',clearSessionCookie());
 const timeout=e.status===504||e.name==='AbortError'||/quá lâu|thời gian/.test(e.message||'');
 return respond(res,timeout?504:e.status||502,{ok:false,error:timeout?'Hết thời gian đọc lượt này. Các phần đã tải vẫn được giữ.':e.message||'Không tải được trang Jira.',code:timeout?'SUMMARY_TIMEOUT':e.code||'SUMMARY_REQUEST',details:{phase:String(req.query?.phase||''),from:String(req.query?.from||''),to:String(req.query?.to||'')}});
 }
};
