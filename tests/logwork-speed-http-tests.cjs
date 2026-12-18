'use strict';
const assert=require('node:assert/strict'),http=require('node:http');
const real=global.fetch,oldSecret=process.env.APP_SESSION_SECRET;
process.env.APP_SESSION_SECRET='fixture-only-speed-validation-1234567890';
const {createSessionCookie}=require('../lib/session');
const single=require('../handlers/worklog'),bulk=require('../handlers/bulk-worklog'),subtasks=require('../handlers/subtasks');
const cookie=createSessionCookie({mode:'basic',username:'fixture',password:'fixture',me:{name:'fixture',key:'fixture'}}).split(';')[0];
let writes=0,batchReads=0,individual=0,busy=false;
const server=http.createServer((req,res)=>{const action=new URL(req.url,'http://localhost').searchParams.get('action');return (action==='subtasks'?subtasks:action==='bulk-worklog'?bulk:single)(req,res);});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 global.fetch=async(url,options={})=>{
  const u=new URL(url);if(u.origin===base)return real(url,options);
  assert.equal(u.origin,'https://task.ascvn.com.vn','Never send a network request outside the local fixture');
  // Every Jira endpoint is fulfilled in memory; real() is used ONLY for localhost.
  const body=options.body?JSON.parse(options.body):{},method=options.method||'GET';
  if(u.pathname==='/rest/api/2/search'){
   const query=body.jql||u.searchParams.get('jql')||'',fields=body.fields||u.searchParams.get('fields')||'';
   if(String(fields).includes('worklog')){batchReads++;return Response.json({total:2,issues:['FIX-1','FIX-2'].map(key=>({key,fields:{worklog:{startAt:0,total:busy?1:0,worklogs:busy?[{id:'known',started:'2026-12-21T09:00:00+0700',timeSpentSeconds:3600,author:{name:'fixture'}}]:[]}}}))});}
   const issues=['FIX-1','FIX-2'].map(key=>({key,fields:{issuetype:{subtask:true},project:{key:'FIX'},summary:'Fixture',status:{name:'Done',statusCategory:{key:'done'}}}}));
   return Response.json({startAt:Number(body.startAt||0),total:2,issues});
  }
  if(u.pathname==='/rest/api/2/worklog/updated')return Response.json({}, {status:404});
  if(/\/issue\/FIX-\d+$/.test(u.pathname))return Response.json({key:'FIX-1',fields:{issuetype:{subtask:true},project:{key:'FIX'},summary:'Fixture',status:{name:'Done',statusCategory:{key:'done'}}}});
  if(/\/worklog$/.test(u.pathname)&&method==='POST'){writes++;return Response.json({id:'created-'+writes,...body},{status:201});}
  if(/\/worklog$/.test(u.pathname)){individual++;return Response.json({startAt:0,total:0,worklogs:[]});}
  throw Error('Unexpected fixture endpoint '+u.pathname);
 };
 const send=async(action,body)=>{const r=await real(base+'/?action='+action,{method:'POST',headers:{cookie,origin:base,'x-forwarded-proto':'http','content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
 const item={key:'FIX-1',project:'FIX',timeSpent:'1h',description:'Fixture'};
 let result=await send('worklog',{...item,date:'2026-12-18',requestId:'speed-http-single-123'});assert.equal(result.status,200,JSON.stringify(result));assert.equal(result.data.totalMinutes,60);assert.equal(batchReads,1);assert.equal(individual,0);assert.equal(writes,1);
 const payload={date:'2026-12-21',items:[item],exactPlan:[{key:'FIX-1',date:'2026-12-21',segments:[{start:'09:00',minutes:60}]}],requestId:'speed-http-bulk-123'};
 result=await send('bulk-worklog',payload);assert.equal(result.status,200,JSON.stringify(result));assert.equal(writes,2);assert.equal(individual,0);
 busy=true;result=await send('bulk-worklog',{...payload,requestId:'speed-http-conflict-123'});assert.equal(result.status,409,JSON.stringify(result));assert.equal(writes,2,'Fresh conflict on server blocks the exact-plan write');
 const response=await real(base+'/?action=subtasks',{headers:{cookie,accept:'application/x-ndjson'}});assert.match(response.headers.get('content-type'),/ndjson/);
 const events=(await response.text()).trim().split('\n').map(JSON.parse);assert(events.some(e=>e.type==='progress'&&e.percent<100));assert.equal(events.filter(e=>e.type==='progress').at(-1).percent,100);assert.equal(events.at(-1).data.issues.length,2);assert.equal(events.at(-1).status,200);assert(events.at(-1).data.performance.subtaskPages>=0);
 console.log('HTTP fixtures: real single/Bulk handlers use fresh batch field without per-issue reads; server rejects newly occupied exact plan before writing; subtasks stream measured progress and final result. No external network or production writes.');
})().finally(async()=>{global.fetch=real;await new Promise(r=>server.close(r));if(oldSecret===undefined)delete process.env.APP_SESSION_SECRET;else process.env.APP_SESSION_SECRET=oldSecret;}).catch(e=>{console.error(e);process.exitCode=1;});
