const assert=require('node:assert/strict'),jira=require('../lib/jira'),session=require('../lib/session'),wlp=require('../lib/worklogpro'),timesheet=require('../lib/stats-timesheet'),users=require('../lib/calendar-users');
(async()=>{
 const me={name:'boss',key:'BOSS'},auth={mode:'basic',username:'boss',password:'fixture',me},keys=Array.from({length:551},(_,i)=>'QA-'+(i+1));let reads=0,fastCalls=0;
 session.getSession=()=>auth;
 Object.assign(jira,{searchIssuesWorkedOnDate:async(_d,_a,_end,max)=>{assert.equal(max,Infinity);return keys;},searchIssuesWithWorklogDate:async()=>keys,searchRecentlyWorkedIssues:async()=>{throw Error('Calendar must not scan all recent tasks')},getIssueWorklogs:async key=>{reads++;return [{id:key.split('-')[1],started:'2027-01-20T08:00:00+0700',timeSpentSeconds:3600,author:me,comment:''},{id:'foreign'+key,started:'2027-01-20T08:00:00+0700',timeSpentSeconds:3600,author:{name:'other',key:'OTHER'}}];},getIssuesByKeys:async ks=>ks.map(key=>({key,fields:{project:{key:'QA'},summary:key,issuetype:{name:'Task',id:'3',subtask:false}}}))});
 users.resolveCalendarUser=async()=>me;users.discoverCalendarUserIssues=async(_d,_e,_u,_a,max)=>{assert.equal(max,Infinity);return keys;};
 wlp.enrichHistory=async items=>{for(const x of items){x.overtimeKnown=true;x.overtime=x.id==='1';}return {unavailable:0};};
 timesheet.page=async f=>{fastCalls++;assert(f.calendar);return {supported:false}};
 require('../lib/calendar-overtime').enrich=wlp.enrichHistory;
 const own=require('../handlers/worklog-history'),viewer=require('../handlers/calendar-history');
 const call=async(handler,query)=>{const res={setHeader(){},end(value){this.data=JSON.parse(value)}};await handler({method:'GET',query:{date:'2027-01-20',endDate:'2027-01-20',scope:'calendar-fast',...query}},res);return res;};
 for(const handler of [own,viewer]){reads=0;const r=await call(handler);assert.equal(r.statusCode,200);assert.equal(reads,551);assert.equal(r.data.items.length,551);assert(!r.data.truncated);assert(r.data.items.every(x=>x.overtimeKnown));if(handler===viewer){assert(r.data.readOnly);assert.equal(r.data.viewedUser.key,'BOSS');}}
 reads=0;const unsupported=await call(own,{fastOnly:'1'});assert.equal(unsupported.statusCode,409);assert.equal(reads,0,'Unsupported timesheet probe must never scan legacy history');
 for(const handler of [own,viewer]){const n=fastCalls;reads=0;const week=await call(handler,{legacy:'1',date:'2027-01-18',endDate:'2027-01-24'});assert.equal(week.statusCode,200);assert.equal(fastCalls,n,'Weekly calendar must skip timesheet probe');assert.equal(reads,551);assert.equal(week.data.items.length,551);}
 const before=fastCalls;const split=await call(own,{date:'2027-01-01',endDate:'2027-01-31',legacy:'1'});assert.equal(split.statusCode,200);assert.equal(split.data.items.length,551);assert.equal(fastCalls,before);
 timesheet.page=async()=>({supported:true,issues:[{key:'QA-1',project:'QA',summary:'Fast',issueType:'Task',issueTypeId:'3',isSubtask:false,worklogs:{items:[{id:'1',date:'2027-01-20',start:'2027-01-20T08:00:00+0700',seconds:3600,overtimeKnown:true,overtime:false}]}}]});
 reads=0;const fast=await call(own);assert.equal(fast.statusCode,200);assert.equal(fast.data.source,'worklogpro-timesheet');assert.equal(reads,0);assert.equal(fast.data.items[0].start,'08:00');
 console.log('Calendar API: self/viewer 551 tasks without 500 cap, exact author filtering and OT, no recent-task scan, fast path zero per-task worklog reads, bounded split and legacy-skip passed.');
})().catch(e=>{console.error(e);process.exit(1)});
