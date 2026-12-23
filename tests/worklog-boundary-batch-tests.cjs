'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),P=require('../lib/batch-plan'),R=require('../lib/batch-review');
const source=fs.readFileSync('batch-calendar.js','utf8'),save=source.slice(source.indexOf(' async function save(){'),source.indexOf(' function completeReview('));
(async()=>{
 for(const cancel of [true,false]){
  const owner={username:'fixture'},nodes=new Map(),events=[];let stopped=false,resolvePrepared,prepared=0,writes=0,finished=null;
  const plans=[{key:'FIX-1',project:'FIX',date:'2026-12-18',minutes:60,summary:'Fixture',segments:[{start:'08:00',minutes:60}]},{key:'FIX-2',project:'FIX',date:'2026-12-21',minutes:60,summary:'Fixture',segments:[{start:'08:00',minutes:60}]}];
  const s={job:{owner,calendarRevision:0,status:{},requestIds:{},dates:plans.map(p=>p.date)},state:{user:owner},window:{QuickJiraCompanyCalendar:{refresh:async()=>{},getRevision:()=>0}},$:id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)},P,R,plans:()=>plans,readOccupied:async()=>({}),startLogProgress(){s.state.logProgress={active:true,percent:0,commitLocked:false}},updateLogProgress(){},update(){},freeze(){},createRequestId:()=> 'fixture-batch-'+Math.random(),invalidateHistoryCache(){},invalidateDayAuditCache(){},showToast(){},completeReview(){s.job=null},loadWorklogHistory:async()=>{},renderWorklogHistory(){},refreshDashboard(){},finishLogProgress:ok=>{finished=ok}};
  s.window.QuickJiraOperations={get stopped(){return stopped},lockCommit(){assert.equal(prepared,2,'All groups must be prepared first');s.state.logProgress.commitLocked=true;s.state.logProgress.percent=80}};
  s.api=async(path,options)=>{
   const body=JSON.parse(options.body);events.push(body.operationPhase);
   if(body.operationPhase==='prepare'){prepared++;if(prepared===2)await new Promise(r=>resolvePrepared=r);return {ok:true,prepared:true,preparationToken:'fixture'};}
   assert(s.state.logProgress.commitLocked);writes++;return {ok:true,commitConfirmed:true,transitions:[]};
  };
  vm.createContext(s);vm.runInContext(fs.readFileSync('worklog-submit.js','utf8'),s);vm.runInContext(save,s);
  const pending=s.save();while(!resolvePrepared)await new Promise(r=>setImmediate(r));
  assert.equal(writes,0);assert(!s.state.logProgress.commitLocked);
  if(cancel){stopped=true;s.job.stopRequested=true;}resolvePrepared();await pending;
  assert.equal(writes,cancel?0:2);assert.equal(finished,!cancel);
  assert.deepEqual(events,cancel?['prepare','prepare']:['prepare','prepare','commit','commit']);
 }
 console.log('Boundary batch: every day/group prepared before first commit; stopping during final preparation creates zero worklogs; lock held through all commits passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
