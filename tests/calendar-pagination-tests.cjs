const assert=require('node:assert/strict'),jira=require('../lib/jira'),{discoverCalendarUserIssues}=require('../lib/calendar-users');
(async()=>{
 let mode='good',calls=0;const auth={mode:'basic',username:'fixture',password:'fixture'},target={name:'fixture',key:'FIX'};
 global.fetch=async(url,opts)=>{
  calls++;const u=new URL(url),q=opts.body?JSON.parse(opts.body):Object.fromEntries(u.searchParams),start=Number(q.startAt||0);let data;
  if(u.pathname.endsWith('/worklog'))data=mode==='missing'?{worklogs:[]}:{total:1,startAt:start,worklogs:[{id:'1'}]};
  else if(mode==='missing')data={issues:[]};
  else if(mode==='repeat')data={total:200,startAt:start,issues:Array.from({length:100},(_,i)=>({key:'QA-'+i}))};
  else data={total:2501,startAt:start,issues:Array.from({length:Math.min(100,2501-start)},(_,i)=>({key:'QA-'+(start+i)}))};
  return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
 };
 for(const read of [()=>jira.searchIssuesWorkedOnDate('2027-01-20',auth,'2027-01-20',Infinity),()=>jira.searchIssuesWithWorklogDate('2027-01-20',auth,'2027-01-20',Infinity),()=>discoverCalendarUserIssues('2027-01-20','2027-01-20',target,auth,Infinity)]){
  mode='good';calls=0;const all=await read();assert.equal(all.length,2501);assert(!all.truncated);assert.equal(calls,26);
  mode='missing';await assert.rejects(read());mode='repeat';await assert.rejects(read());
 }
 mode='good';assert.equal((await jira.getIssueWorklogs('QA-1',auth,{strict:true})).length,1);mode='missing';await assert.rejects(jira.getIssueWorklogs('QA-1',auth,{strict:true}));
 console.log('Calendar pagination: three discovery readers fetch all 2501 tasks, reject missing totals/repeated pages; strict worklog completeness passed.');
})().catch(e=>{console.error(e);process.exit(1)});
