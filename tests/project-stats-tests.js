'use strict';
const assert=require('node:assert/strict'),http=require('node:http');
const api=require('../api'),{createSessionCookie}=require('../lib/session'),{aggregate,manDays,firstWorklog,memberMatches}=require('../lib/project-stats'),{filters}=require('../handlers/project-stats');
const original=global.fetch;let server,mode='',writes=0,pluginReads=0,queries=[];
const log=(id,author='a',started='2026-10-22T08:00:00.000+0700')=>({id:String(id),author:{key:author,displayName:author},started,timeSpentSeconds:1800,comment:'Fixture'});
(async()=>{
 process.env.APP_SESSION_SECRET='project-stats-v131-tests-secret-longer-than-32';delete process.env.WORKLOGPRO_OVERTIME_ATTRIBUTE_ID;
 const cookie=createSessionCookie({mode:'basic',username:'boss',password:'fixture',me:{name:'boss'}}).split(';')[0];
 global.fetch=async(url,opts={})=>{const u=new URL(url),p=u.pathname,m=opts.method||'GET';assert.equal(u.origin,'https://task.ascvn.com.vn');
  if(p==='/rest/api/2/field')return Response.json([{id:'customfield_12345',name:'Sub-task Type'}]);
  if(p==='/rest/api/2/search'){
   const b=m==='POST'?JSON.parse(opts.body):Object.fromEntries(u.searchParams);queries.push(b);assert(!b.jql.includes('worklogDate'));assert(!b.jql.includes('worklogAuthor'));assert(!b.jql.includes('assignee'));
   if(mode==='unauth')return Response.json({}, {status:401});if(mode==='denied')return Response.json({}, {status:403});
   if(mode==='benchmark'){const start=Number(b.startAt);return Response.json({startAt:start,total:1000,issues:Array.from({length:100},(_,i)=>({key:'CAL-'+(start+i+1),fields:{summary:'Small log',project:{key:'CAL'},issuetype:{subtask:true},worklog:{startAt:0,total:1,worklogs:[log(start+i+10000)]}}}))});}
   if(mode==='no-worklog'&&b.fields.includes('worklog'))return Response.json({errorMessages:['unsupported worklog field']},{status:400});
   if(mode==='embedded'){return Response.json({startAt:0,total:6,issues:[
    {key:'CAL-1',fields:{summary:'Complete',parent:{key:'CAL-99'},customfield_12345:{id:'10',value:'Testing'},project:{key:'CAL'},issuetype:{subtask:true},worklog:{startAt:0,total:2,worklogs:[log(101),log(102,'b','2012-01-01T08:00:00.000+0700')]}}},
    {key:'CAL-2',fields:{summary:'Empty',project:{key:'CAL'},issuetype:{subtask:true},worklog:{startAt:0,total:0,worklogs:[]}}},
    {key:'CAL-3',fields:{summary:'Partial',project:{key:'CAL'},issuetype:{subtask:true},worklog:{startAt:0,total:30,worklogs:[log(103)]}}},
    {key:'CAL-4',fields:{summary:'Missing',project:{key:'CAL'},issuetype:{subtask:true}}},
    {key:'CAL-5',fields:{summary:'Malformed',project:{key:'CAL'},issuetype:{subtask:true},worklog:{startAt:0,total:1,worklogs:[{id:'104'}]}}},
    {key:'CAL-6',fields:{summary:'Conflicting empty',project:{key:'CAL'},issuetype:{subtask:true},timespent:1800,worklog:{startAt:0,total:0,worklogs:[]}}}
   ]});}
   const start=Number(b.startAt),project=b.jql.includes('project = "CAL"')?'CAL':'OTHER';
   return Response.json({startAt:mode==='bad-page'?start+1:start,total:mode==='empty'?0:start+1,issues:mode==='empty'?[]:[{key:project+'-1',fields:{summary:'Fixture',project:{key:project},issuetype:{subtask:true}}}]});
  }
  if(p.includes('/issue/')&&p.endsWith('/worklog')){
   if(m!=='GET'){writes++;throw Error('No writes allowed');}
   if(mode==='worklog-denied')return Response.json({}, {status:403});const start=Number(u.searchParams.get('startAt'));
   if(mode==='bad-worklog')return Response.json({total:2,startAt:start});
   if(mode==='first-pages'){return Response.json({total:2,startAt:start,worklogs:[start===0?log(90,'new','2026-10-22T08:00:00.000+0700'):log(91,'first','2010-01-01T23:30:00.000Z')]});}
   if(mode==='big'){assert.equal(u.searchParams.get('maxResults'),'500');const rows=Array.from({length:Math.min(500,501-start)},(_,i)=>log(1000+start+i));return Response.json({total:501,startAt:start,worklogs:rows});}
   const rows=start===0?[log(101),log(102,'b','2012-01-01T08:00:00.000+0700'),log(103,'a','2026-10-21T17:30:00.000Z')]:[log(104)];
   return Response.json({total:4,startAt:start,worklogs:rows});
  }
  if(p.endsWith('/attr'))pluginReads++;
  if(p.endsWith('/attr'))return mode==='ot-denied'?Response.json({}, {status:403}):Response.json([{id:1,name:'Over Time?',type:'BOOL',enabled:true}]);
  if(p.includes('/latest/worklog')){const id=u.searchParams.get('id');return Response.json({projects:[{issues:[{key:'CAL-1',workLogs:[{id,workLogAttributes:[{attrTypeId:1,attrValue:id==='101'?'yes':'no'}]}]}]}]});}
  throw Error('Unexpected '+m+' '+p);
 };
 server=http.createServer((req,res)=>api(req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const request=async(q={},auth=true,method='GET')=>{const r=await original(base+'/api?'+new URLSearchParams({action:'project-stats',from:'2026-10-22',to:'2026-10-22',...q}),{method,headers:auth?{cookie}:{}});return {status:r.status,data:await r.json(),headers:r.headers};};
 let r=await request();assert.equal(r.status,200);assert.equal(queries.at(-1).jql,'ORDER BY id ASC');assert.equal(r.data.issues[0].project,'OTHER');assert.equal(r.headers.get('cache-control'),'no-store');
 r=await request({project:'CAL',startAt:7000});assert.equal(r.status,200);assert.equal(queries.at(-1).startAt,7000,'No 5000 issue cap');
 r=await request({from:'2000-01-01',to:'2026-12-31'});assert.equal(r.status,200,'No date range cap');
 r=await request({op:'worklogs',project:'CAL',key:'CAL-1'});assert.equal(r.data.items.length,2);assert(r.data.hasMore);assert.equal(r.data.nextStartAt,3);assert(r.data.items[0].overtimeKnown);assert(r.data.items[0].overtime);
 let next=await request({op:'worklogs',project:'CAL',key:'CAL-1',startAt:3});assert(!next.data.hasMore);assert.equal(aggregate([...r.data.items,...next.data.items]).seconds,5400);
 r=await request({op:'worklogs',key:'CAL-1',all:1,from:'',to:''});assert.equal(r.data.items.length,3,'All time includes old worklogs');assert.equal(r.data.items[1].authorId,'b');
 const before=pluginReads;
 r=await request({op:'worklogs',key:'CAL-1',ot:'0'});assert.equal(pluginReads,before,'Raw hours return without waiting for WorklogPRO');assert(r.data.items.every(x=>!x.overtimeKnown));
 r=await request({op:'overtime',ids:'101,103'});assert.equal(r.status,200);assert.equal(r.data.items.length,2);assert(r.data.items[0].overtimeKnown&&r.data.items[0].overtime);assert(!r.data.items[1].overtime);
 assert.equal((await request({op:'overtime',ids:'101'},false)).status,401);
 const batch=await request({op:'overtime',reader:'native',ids:Array.from({length:50},(_,i)=>String(i+1)).join(',')});assert.equal(batch.status,200);assert.equal(batch.data.items.length,50);
 assert.equal((await request({op:'overtime',reader:'invalid',ids:'101'})).status,400);

 for(const ids of ['', '101,101', 'abc', '0', Array.from({length:51},(_,i)=>String(i+1)).join(',')])assert.equal((await request({op:'overtime',ids})).status,400);
 assert.equal(queries[0].maxResults,100);
 const authorOnly=await request({op:'worklogs',key:'CAL-1',author:'A',ot:'0'});assert(authorOnly.data.items.length>0);assert(authorOnly.data.items.every(x=>x.authorId==='a'),'Filter actual worklog author, case insensitive');assert.equal(authorOnly.data.ids.length,3,'Retain pagination ids for other authors');
 const absent=await request({op:'worklogs',key:'CAL-1',author:'nobody',ot:'0'});assert.equal(absent.data.items.length,0);assert.equal(absent.data.nextStartAt,3);
 assert.equal((await request({author:'bad\nname'})).status,400);
 mode='big';const large=await request({op:'worklogs',key:'CAL-1',ot:'0'});assert.equal(large.data.items.length,500);assert.equal(large.data.nextStartAt,500);
 const tail=await request({op:'worklogs',key:'CAL-1',ot:'0',startAt:500});assert.equal(tail.data.items.length,1);assert(!tail.data.hasMore);assert.equal(aggregate([...large.data.items,...tail.data.items]).seconds,501*1800);mode='';

 mode='embedded';const enriched=await request({project:'CAL',analytics:'1'});assert.equal(enriched.data.issues[0].parentKey,'CAL-99');assert.equal(enriched.data.issues[0].subtaskType,'Testing');assert(enriched.data.issues[0].subtaskTypeKnown);r=await request({project:'CAL'});assert.equal(r.status,200);assert.equal(r.data.issues[0].worklogs.items.length,1,'Embedded data is filtered by actual worklog date');
 assert.equal(r.data.issues[0].worklogs.firstWorklog.authorId,'b');assert.equal(r.data.issues[0].worklogs.firstWorklog.date,'2012-01-01','First entry survives period filter');assert.equal(r.data.issues[1].worklogs.firstWorklog,null);
 assert.equal(r.data.issues[0].worklogs.ids.length,2);assert(!r.data.issues[0].worklogs.hasMore);assert.equal(r.data.issues[1].worklogs.total,0);
 for(const i of r.data.issues.slice(2))assert.equal(i.worklogs,undefined,'Partial/missing/malformed fields must use paged GET');
 r=await request({project:'CAL',all:1});assert.equal(r.data.issues[0].worklogs.items.length,2);mode='';
 mode='first-pages';const firstPage=await request({op:'worklogs',key:'CAL-1',ot:'0'}),lastPage=await request({op:'worklogs',key:'CAL-1',ot:'0',startAt:1});assert.equal(lastPage.data.items.length,0);const earliest=firstWorklog(firstPage.data.firstWorklog,lastPage.data.firstWorklog);assert.equal(earliest.authorId,'first');assert.equal(earliest.date,'2010-01-02','Vietnam work date uses started, not creation or lexical ISO order');mode='';
 assert.equal(manDays(28800),'1');assert.equal(manDays(3600),'0,13');assert.equal(manDays(0),'0');assert.equal(manDays(72000),'2,5');
 assert(memberMatches({name:'Võ Đức Huy',username:'huyvd',id:'abc'},'vo huy'));assert(memberMatches({name:'Võ Đức Huy',username:'huyvd'},'HUYVD'));assert(!memberMatches({name:'Huy'},'Alice'));
 assert.equal(firstWorklog({key:'CAL-1',id:'1',start:'2026-10-22T08:00:00+0700'},{key:'CAL-2',id:'2',start:'2026-10-22T01:30:00Z'}).id,'1','Compare absolute instants across offsets');
 mode='no-worklog';r=await request({project:'CAL'});assert.equal(r.status,200);assert(!queries.at(-1).fields.includes('worklog'));
 mode='benchmark';let count=0,seconds=0,requests=0;
 for(let cursor=0;cursor<1000;cursor+=100){const page=await request({project:'CAL',all:1,startAt:cursor});assert.equal(page.status,200);requests++;for(const i of page.data.issues){assert(i.worklogs&&!i.worklogs.hasMore);count++;seconds+=aggregate(i.worklogs.items).seconds;}}
 assert.equal(count,1000);assert.equal(seconds,1000*1800);assert.equal(requests,10);
 console.log('Fixture 1,000 complete small worklogs: raw-hour requests 1,010 → 10; exact total unchanged (OT requests excluded).');mode='';
 assert.equal(filters({all:'1',startAt:'10001'}).startAt,10001);
 for(const q of [{project:'CAL" OR 1=1'},{from:'2026-02-30'},{to:'2020-01-01'},{startAt:-1},{startAt:'1.2'},{op:'delete'},{op:'worklogs',key:'OTHER-1',project:'CAL'}])assert.equal((await request(q)).status,400);
 assert.equal((await request({},false)).status,401);assert.equal((await request({},true,'POST')).status,405);
 mode='bad-page';assert.equal((await request()).status,502);mode='bad-worklog';assert.equal((await request({op:'worklogs',key:'CAL-1'})).status,502);mode='worklog-denied';assert.equal((await request({op:'worklogs',key:'CAL-1'})).status,403);
 mode='ot-denied';r=await request({op:'worklogs',key:'CAL-1'});assert(r.data.items.every(x=>!x.overtimeKnown));mode='denied';assert.equal((await request()).status,403);mode='empty';r=await request();assert.equal(r.data.issues.length,0);assert(!r.data.hasMore);
 mode='unauth';r=await request();assert.equal(r.status,401);assert(r.headers.get('set-cookie'));assert.equal(writes,0);
 console.log('Project stats V1.33.0: raw hours/OT batches, all/one projects, unlimited valid range/all-time, paged issues/worklogs beyond old caps, timezone/author/native OT, auth/validation/errors/no writes passed.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{global.fetch=original;if(server)await new Promise(r=>server.close(r));});
