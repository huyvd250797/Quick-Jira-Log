'use strict';
const assert=require('node:assert/strict');
const jira=require('../lib/jira'),original={...jira},realFetch=global.fetch;
const {completeWorklogs}=require('../lib/guard-worklogs');
const log=(id,started='2026-12-18T08:00:00+0700',author='boss')=>({id:String(id),author:{name:author},started,timeSpentSeconds:1800});
(async()=>{
 for(const field of [undefined,{}, {startAt:0,total:2,worklogs:[log(1)]},{startAt:1,total:1,worklogs:[log(1)]},{startAt:0,total:1,worklogs:[{}]},{startAt:0,total:2,worklogs:[log(1),log(1)]}])assert.equal(completeWorklogs(field),null);
 assert.deepEqual(completeWorklogs({startAt:0,total:0,worklogs:[]}),[]);
 const keys=Array.from({length:121},(_,i)=>'FAST-'+(i+1));let individual=0,batches=0,active=0,peak=0,hour='08',validated=false,deny=false;
 const records=key=>key==='FAST-1'?[log(1,`2026-12-18T${hour}:00:00+0700`),log(2,'2026-12-18T11:00:00+0700','other'),log(3,'2026-12-17T10:00:00+0700')]:[];
 Object.assign(jira,{
  searchIssuesWorkedOnDate:async()=>keys,searchRecentlyWorkedIssues:async()=>[],searchRecentlyUpdatedIssues:async()=>[],searchIssuesWithWorklogDate:async()=>[],getRecentlyChangedWorklogs:async()=>({supported:true,worklogs:[]}),
  getIssueWorklogs:async key=>{assert(validated);individual++;if(deny&&key==='FAST-1')throw new jira.JiraError('denied',403);return records(key);},
  getIssuesByKeys:async(batch,session,options)=>{assert(validated);assert.deepEqual(options.fields,['key','worklog']);batches++;active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,5));active--;return batch.map(key=>({key,fields:{worklog:key==='FAST-2'?{startAt:0,total:100,worklogs:[]}:key==='FAST-3'?undefined:key==='FAST-4'?{startAt:0,total:1,worklogs:[{}]}:{startAt:0,total:records(key).length,worklogs:records(key)}}}));}
 });
 delete require.cache[require.resolve('../lib/worklog-guard')];const guard=require('../lib/worklog-guard');
 validated=true;const before=await guard.loadOccupiedRanges('2026-12-18',['FAST-1'],{name:'boss'},{username:'boss'});assert.equal(individual,121);
 individual=0;let release;const validation=new Promise(r=>release=r);validated=false;
 const job=guard.loadOccupiedRanges('2026-12-18',['FAST-1'],{name:'boss'},{username:'boss'},{batchWorklogs:true,beforeRead:validation});
 await new Promise(r=>setTimeout(r,10));assert.equal(batches,0,'No batch worklog read before metadata validation');validated=true;release();const after=await job;
 assert.deepEqual(after.occupied,before.occupied);assert.equal(after.occupied.length,1,'Still filter foreign author and Vietnam day');assert.equal(batches,3);assert.equal(individual,3,'Truncated, absent and malformed embedded fields require complete direct read');assert(peak<=3);
 hour='09';const fresh=await guard.loadOccupiedRanges('2026-12-18',['FAST-1'],{name:'boss'},{username:'boss'},{batchWorklogs:true});assert.equal(fresh.occupied[0].start,540,'Every new save reads fresh data');
 jira.getIssuesByKeys=async()=>{throw new jira.JiraError('unsupported',403);};individual=0;await guard.loadOccupiedRanges('2026-12-18',['FAST-1'],{name:'boss'},{username:'boss'},{batchWorklogs:true});assert.equal(individual,121,'Search unsupported falls back to authoritative endpoints');
 deny=true;await assert.rejects(guard.loadOccupiedRanges('2026-12-18',['FAST-1'],{name:'boss'},{username:'boss'},{batchWorklogs:true}),e=>e.status===403);
 Object.assign(jira,original);
 let activePages=0,peakPages=0;const calls=[];let failPage=false;
 global.fetch=async(url,options)=>{const u=new URL(url),body=options.body?JSON.parse(options.body):Object.fromEntries(u.searchParams),start=Number(body.startAt),size=Math.min(25,Number(body.maxResults));calls.push(start);activePages++;peakPages=Math.max(peakPages,activePages);await new Promise(r=>setTimeout(r,start===25?15:3));activePages--;return Response.json({startAt:start,total:231,issues:Array.from({length:failPage&&start===50?0:Math.min(size,231-start)},(_,i)=>({key:'FAST-'+(start+i+1)}))});};
 const updates=[],result=await jira.searchWorklogCandidateSubtasks({mode:'basic',username:'boss',password:'fixture'},500,{onProgress:(done,total)=>updates.push(done/total)});
 assert.equal(result.issues.length,231);assert.equal(result.issues[230].key,'FAST-231');assert.equal(new Set(result.issues.map(x=>x.key)).size,231);assert(peakPages<=3&&peakPages>1);assert(updates.every((n,i)=>!i||n>=updates[i-1]));assert.equal(updates.at(-1),1);assert(calls.includes(225));
 failPage=true;await assert.rejects(jira.searchWorklogCandidateSubtasks({},500),e=>e.status===502);
 console.log('Speed: 121 individual authoritative worklog reads → 3 batch reads + 3 fallback reads; same author/date/occupied ranges; validation barrier, fresh next save and fail closed retained. Subtask pagination concurrent ≤3, Jira cap25, ordered231 rows, missing-page rejection and measured progress passed. Fixture only, no live-Jira latency claim.');
})().finally(()=>{Object.assign(jira,original);global.fetch=realFetch;}).catch(e=>{console.error(e);process.exitCode=1;});
