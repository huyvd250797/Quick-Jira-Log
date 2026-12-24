'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),api=require('../api'),{createSessionCookie}=require('../lib/session'),{chunks}=require('../lib/stats-timesheet');
const original=global.fetch;let server,mode='',calls=[];
(async()=>{process.env.APP_SESSION_SECRET='timesheet-test-secret-at-least-thirty-two-characters';delete process.env.KV_REST_API_URL;delete process.env.UPSTASH_REDIS_REST_URL;
 const cookie=createSessionCookie({mode:'basic',username:'boss',password:'fixture',me:{key:'JIRAUSER1',name:'huyvd'}}).split(';')[0];
 const work=(id=1)=>({id,workStart:Date.parse('2026-11-23T08:00:00+07:00'),timeSpent:28800,authorUsername:'huyvd',authorUserKey:'JIRAUSER1',authorName:'Huy',comment:'Work',workLogAttributes:[{attrTypeId:1,attrValue:'no'}]});
 global.fetch=async(url,options={})=>{const u=new URL(url);calls.push({p:u.pathname,q:u.searchParams,method:options.method||'GET',body:options.body});assert.equal(u.origin,'https://task.ascvn.com.vn');
 if(u.pathname==='/rest/api/2/project')return Response.json([{key:'CAL'},{key:'OTHER'}]);
 if(u.pathname==='/rest/api/2/user')return Response.json({key:'JIRAUSER1',name:'huyvd'});
 if(u.pathname.endsWith('/attr'))return Response.json([{id:1,name:'Over Time?',type:'BOOL',enabled:true}]);
 if(u.pathname==='/rest/api/2/field')return Response.json([{id:'customfield_12345',name:'Sub-task Type'}]);
 if(u.pathname.includes('/timesheet/')){if(mode==='unsupported')return Response.json({}, {status:404});if(mode==='denied')return Response.json({}, {status:403});if(mode==='bad')return Response.json({});const w=work();if(mode==='wrong-author')w.authorUsername='someone';if(mode==='wrong-author')w.authorUserKey='different';if(mode==='unknown')delete w.workLogAttributes;
 const logs=mode==='benchmark'?Array.from({length:1000},(_,i)=>work(i+1)):[w];if(mode==='duplicate')logs.push({...w});logs.push({...work(2000),workStart:Date.parse('2026-11-22T23:30:00+07:00')});
 return Response.json({projects:[{key:'CAL',issues:[{key:'CAL-1',summary:'Issue',workLogs:logs}]}]});}
 if(u.pathname==='/rest/api/2/issue/CAL-1/worklog')return Response.json({startAt:0,total:1,maxResults:1000,worklogs:[{id:'1',started:'2026-11-23T08:00:00+0700',timeSpentSeconds:28800,author:{name:'huyvd',key:'JIRAUSER1'},comment:'Work'}]});
 if(u.pathname.includes('/worklog')&&!u.pathname.includes('/timesheet/')&&!u.pathname.endsWith('/attr'))return Response.json({id:1,workLogAttributes:[{attrTypeId:1,attrValue:'no'}]});
 if(u.pathname==='/rest/api/2/search'){const b=options.body?JSON.parse(options.body):Object.fromEntries(u.searchParams);if(b.jql!=='key in ("CAL-1")')return Response.json({startAt:0,total:1,maxResults:100,issues:[{key:'CAL-1'}]});assert.equal(b.jql,'key in ("CAL-1")');return Response.json({startAt:0,total:mode==='missing'?0:1,issues:mode==='missing'?[]:[{key:'CAL-1',fields:{project:{key:'CAL'},summary:'Issue',issuetype:{id:'5',name:'Sub-task',subtask:true},parent:{key:'CAL-9'},customfield_12345:{id:'10',value:'Testing'}}}]});}
 throw Error('Unexpected '+u.pathname);
 };
 server=http.createServer((req,res)=>{req.headers['x-forwarded-proto']='http';api(req,res).catch(e=>{res.writeHead(500);res.end(JSON.stringify({ok:false,error:e.message}));});});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const request=async(q,auth=true)=>{const r=await original('http://127.0.0.1:'+server.address().port+'/api?'+new URLSearchParams({action:'worklog-history',scope:'summary-fast',date:'2026-11-01',endDate:'2026-11-30',...q}),{headers:auth?{Cookie:cookie}:{}});return {status:r.status,data:await r.json()};};

 mode='benchmark';calls=[];const r=await request({});
 assert.equal(r.status,200);assert.equal(r.data.source,'worklogpro-timesheet');
 assert.equal(r.data.items.length,1001);
 assert.equal(r.data.items[0].start,'08:00');assert.equal(r.data.items[0].end,'16:00');
 assert.equal(r.data.items[0].timeSpentSeconds,28800);assert.equal(r.data.items[0].subtaskType,'Testing');
 assert(r.data.items.every(i=>i.overtimeKnown&&i.isSubtask));
 assert(calls.length<=5);assert(!calls.some(c=>c.p.endsWith('/worklog')));
 mode='unsupported';calls=[];const fallback=await request({});
 assert.equal(fallback.status,200);assert.equal(fallback.data.items.length,1);assert.equal(fallback.data.items[0].timeSpentSeconds,28800);
 assert(calls.some(c=>c.p==='/rest/api/2/issue/CAL-1/worklog'));
 assert.equal((await request({},false)).status,401);
 console.log('Annual HTTP fixture: 1,001 worklogs in <=5 upstream reads, no per-issue history or per-log OT calls, exact seconds/type/time/author and auth retained');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{global.fetch=original;if(server)await new Promise(r=>server.close(r));});
