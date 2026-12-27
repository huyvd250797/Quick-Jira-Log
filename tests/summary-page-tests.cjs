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
 if(u.pathname.includes('/timesheet/')){if(mode==='timeout'){let e=Error('timeout');e.name='AbortError';throw e;}if(mode==='unsupported')return Response.json({}, {status:404});if(mode==='denied')return Response.json({}, {status:403});if(mode==='bad')return Response.json({});const w=work();if(mode==='wrong-author')w.authorUsername='someone';if(mode==='wrong-author')w.authorUserKey='different';if(mode==='unknown')delete w.workLogAttributes;
 const logs=mode==='benchmark'?Array.from({length:1000},(_,i)=>work(i+1)):[w];if(mode==='duplicate')logs.push({...w});logs.push({...work(2000),workStart:Date.parse('2026-11-22T23:30:00+07:00')});
 return Response.json({projects:[{key:'CAL',issues:[{key:'CAL-1',summary:'Issue',workLogs:logs}]}]});}
 if(u.pathname==='/rest/api/2/issue/CAL-1/worklog')return Response.json({startAt:0,total:1,maxResults:1000,worklogs:[{id:'1',started:'2026-11-23T08:00:00+0700',timeSpentSeconds:28800,author:{name:'huyvd',key:'JIRAUSER1'},comment:'Work'}]});
 if(u.pathname.includes('/worklog')&&!u.pathname.includes('/timesheet/')&&!u.pathname.endsWith('/attr'))return Response.json({id:1,workLogAttributes:[{attrTypeId:1,attrValue:'no'}]});
 if(u.pathname==='/rest/api/2/search'){const b=options.body?JSON.parse(options.body):Object.fromEntries(u.searchParams);if(b.jql!=='key in ("CAL-1")')return Response.json({startAt:0,total:1,maxResults:100,issues:[{key:'CAL-1'}]});assert.equal(b.jql,'key in ("CAL-1")');return Response.json({startAt:0,total:mode==='missing'?0:1,issues:mode==='missing'?[]:[{key:'CAL-1',fields:{project:{key:'CAL'},summary:'Issue',issuetype:{id:'5',name:'Sub-task',subtask:true},parent:{key:'CAL-9'},customfield_12345:{id:'10',value:'Testing'}}}]});}
 throw Error('Unexpected '+u.pathname);
 };
 server=http.createServer((req,res)=>{req.headers['x-forwarded-proto']='http';api(req,res).catch(e=>{res.writeHead(500);res.end(JSON.stringify({ok:false,error:e.message}));});});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const request=async(q,auth=true)=>{const r=await original('http://127.0.0.1:'+server.address().port+'/api?'+new URLSearchParams({action:'summary-page',phase:'timesheet',from:'2026-11-01',to:'2026-11-30',...q}),{headers:auth?{Cookie:cookie}:{}});return {status:r.status,data:await r.json()};};


 let r=await request({});assert.equal(r.status,200);assert(r.data.supported);assert.equal(r.data.items.length,2);
 mode='unsupported';calls=[];r=await request({});assert.equal(r.data.supported,false);assert(!calls.some(c=>c.p.includes('/search')));
 mode='timeout';calls=[];r=await request({});assert.equal(r.status,504);assert.equal(r.data.code,'SUMMARY_TIMEOUT');assert.equal(calls.filter(c=>c.p.includes('/timesheet/')).length,1);assert(!calls.some(c=>c.p.includes('/search')));
 mode='';r=await request({phase:'date'});assert.equal(r.status,200);assert.equal(r.data.hasMore,false);assert.deepEqual(r.data.keys,['CAL-1']);
 r=await request({phase:'logs',key:'CAL-1'});assert.equal(r.status,200);assert.equal(r.data.items[0].timeSpentSeconds,28800);assert.equal(r.data.nextStartAt,1);
 assert.equal((await request({},false)).status,401);assert.equal((await request({phase:'logs',key:'invalid'})).status,400);
 assert.equal((await request({to:'2027-01-01'})).status,400);
 calls=[];const raw=await request({phase:'logs',key:'CAL-1',raw:'1',to:'2026-11-22'});
 assert.equal(raw.status,200);assert.equal(raw.data.items.length,1);assert.equal(calls.length,1);
 assert.equal(raw.data.performance.upstreamCalls,1);
 const metadata=await request({phase:'metadata',keys:'CAL-1'});assert.equal(metadata.status,200);assert.equal(metadata.data.issues[0].subtaskType,'Testing');
 const fixtureFetch=global.fetch;
 global.fetch=async(url,o)=>new URL(url).pathname==='/rest/api/2/issue/CAL-1/worklog'?Response.json({},{status:403}):fixtureFetch(url,o);
 const denied=await request({phase:'logs',key:'CAL-1'});assert.equal(denied.status,403);assert.equal(denied.data.code,'SUMMARY_PERMISSION');
 global.fetch=async(url,o)=>new URL(url).pathname==='/rest/api/2/search'?Response.json({startAt:0,total:3000,issues:[]}):fixtureFetch(url,o);
 const malformed=await request({phase:'date'});assert.equal(malformed.status,502);assert.equal(malformed.data.code,'SUMMARY_INCOMPLETE_PAGE');
 global.fetch=fixtureFetch;
 const {withJiraReadScope}=require('../lib/jira-read-scope'),{jiraFetch}=require('../lib/jira');
 let fetches=0;global.fetch=async(url,o)=>{fetches++;return new Promise((_,reject)=>o.signal.addEventListener('abort',()=>{const e=Error('abort');e.name='AbortError';reject(e)},{once:true}));};
 const start=Date.now();
 await assert.rejects(()=>withJiraReadScope(()=>jiraFetch('/rest/api/2/myself',{timeoutMs:10000}),{deadline:Date.now()+450,maxAttempts:1}),e=>e.status===504);
 assert(Date.now()-start<1500);assert.equal(fetches,1);
 console.log('Summary-page HTTP: auth, exact totals, permission/schema path, no long fallback after timeout, single attempt, scope deadline abort and page validation passed');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{global.fetch=original;if(server)await new Promise(r=>server.close(r));});
