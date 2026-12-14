'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),api=require('../api'),{createSessionCookie}=require('../lib/session'),{chunks}=require('../lib/stats-timesheet');
const original=global.fetch;let server,mode='',calls=[];
(async()=>{process.env.APP_SESSION_SECRET='timesheet-test-secret-at-least-thirty-two-characters';delete process.env.KV_REST_API_URL;delete process.env.UPSTASH_REDIS_REST_URL;
 const cookie=createSessionCookie({mode:'basic',username:'boss',password:'fixture',me:{key:'boss-key',name:'boss'}}).split(';')[0];
 const work=(id=1)=>({id,workStart:Date.parse('2026-11-23T08:00:00+07:00'),timeSpent:28800,authorUsername:'huyvd',authorUserKey:'JIRAUSER1',authorName:'Huy',comment:'Work',workLogAttributes:[{attrTypeId:1,attrValue:'no'}]});
 global.fetch=async(url,options={})=>{const u=new URL(url);calls.push({p:u.pathname,q:u.searchParams,method:options.method||'GET',body:options.body});assert.equal(u.origin,'https://task.ascvn.com.vn');
 if(u.pathname==='/rest/api/2/project')return Response.json([{key:'CAL'},{key:'OTHER'}]);
 if(u.pathname==='/rest/api/2/user')return Response.json({key:'JIRAUSER1',name:'huyvd'});
 if(u.pathname.endsWith('/attr'))return Response.json([{id:1,name:'Over Time?',type:'BOOL',enabled:true}]);
 if(u.pathname==='/rest/api/2/field')return Response.json([{id:'customfield_12345',name:'Sub-task Type'}]);
 if(u.pathname.includes('/timesheet/')){if(mode==='unsupported')return Response.json({}, {status:404});if(mode==='denied')return Response.json({}, {status:403});if(mode==='bad')return Response.json({});const w=work();if(mode==='wrong-author')w.authorUsername='someone';if(mode==='wrong-author')w.authorUserKey='different';if(mode==='unknown')delete w.workLogAttributes;
 const logs=mode==='benchmark'?Array.from({length:1000},(_,i)=>work(i+1)):[w];if(mode==='duplicate')logs.push({...w});logs.push({...work(2000),workStart:Date.parse('2026-11-22T23:30:00+07:00')});
 return Response.json({projects:[{key:'CAL',issues:[{key:'CAL-1',summary:'Issue',workLogs:logs}]}]});}
 if(u.pathname==='/rest/api/2/search'){const b=JSON.parse(options.body);assert.equal(b.jql,'key in ("CAL-1")');return Response.json({startAt:0,total:mode==='missing'?0:1,issues:mode==='missing'?[]:[{key:'CAL-1',fields:{project:{key:'CAL'},summary:'Issue',issuetype:{id:'5',name:'Sub-task',subtask:true},parent:{key:'CAL-9'},customfield_12345:{id:'10',value:'Testing'}}}]});}
 throw Error('Unexpected '+u.pathname);
 };
 server=http.createServer((req,res)=>{req.headers['x-forwarded-proto']='http';api(req,res).catch(e=>{res.writeHead(500);res.end(JSON.stringify({ok:false,error:e.message}));});});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const request=async(q,auth=true)=>{const r=await original('http://127.0.0.1:'+server.address().port+'/api?'+new URLSearchParams({action:'project-stats',from:'2026-11-23',to:'2026-11-29',...q}),{headers:auth?{Cookie:cookie}:{}});return {status:r.status,data:await r.json()};};
 assert.deepEqual(chunks('2026-11-23','2027-01-02'),[{from:'2026-11-23',to:'2026-11-30'},{from:'2026-12-01',to:'2026-12-31'},{from:'2027-01-01',to:'2027-01-02'}]);
 let r=await request({op:'fast-plan'});assert(r.data.supported);assert.equal(r.data.tasks.length,2);assert.equal((await request({op:'fast-plan',author:'huyvd'})).data.tasks.length,1);assert.equal((await request({op:'fast-plan',all:'1'})).data.supported,false);
 calls=[];r=await request({op:'timesheet',author:'HUYVD'});assert.equal(r.status,200);assert(r.data.supported);const issue=r.data.issues[0];assert.equal(issue.worklogs.items.length,1);assert.equal(issue.worklogs.items[0].seconds,28800);assert.equal(issue.worklogs.items[0].date,'2026-11-23');assert(issue.worklogs.items[0].overtimeKnown);assert.equal(issue.parentKey,'CAL-9');assert.equal(issue.subtaskType,'Testing');assert(calls.every(c=>!c.p.endsWith('/worklog')));assert(calls.find(c=>c.p.includes('/timesheet/')).q.get('startDate')==='2026/11/22');
 mode='benchmark';calls=[];r=await request({op:'timesheet',author:'huyvd'});assert.equal(r.data.issues[0].worklogs.items.length,1000);assert(calls.length<=5);console.log('Timesheet fixture: 1,000 worklogs read with <=5 upstream calls including identity, OT metadata and result issue metadata; no per-worklog reads.');
 for(mode of ['unsupported','denied'])assert.equal((await request({op:'timesheet',author:'huyvd'})).data.supported,false);
 for(mode of ['bad','duplicate','wrong-author','missing'])assert.equal((await request({op:'timesheet',author:'huyvd'})).status,502,mode);
 mode='unknown';r=await request({op:'timesheet',project:'CAL'});assert.equal(r.data.issues[0].worklogs.items[0].overtimeKnown,false);
 assert.equal((await request({op:'timesheet',author:'huyvd'},false)).status,401);assert.equal((await request({op:'timesheet',author:'huyvd',to:'2026-12-29'})).status,400);
 console.log('Timesheet HTTP: user/project/all-project plan, month chunks, author identity, Vietnam dates/padding, result metadata, OT unknown, malformed/duplicate/missing data, permission fallback and auth passed.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{global.fetch=original;if(server)await new Promise(r=>server.close(r));});
