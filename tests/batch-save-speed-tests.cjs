'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),P=require('../lib/batch-plan'),R=require('../lib/batch-review');
const source=fs.readFileSync('batch-calendar.js','utf8'),save=source.slice(source.indexOf(' async function save(){'),source.indexOf(' function completeReview('));
const deferred=()=>{let resolve;return {promise:new Promise(r=>resolve=r),resolve:v=>resolve(v)};};
(async()=>{
 for(const twoDays of [false,true]){
  const owner={username:'fixture'},history=deferred(),preflight=deferred(),nodes=new Map();let reads=0,writes=0,finished=false;
  const plans=[{key:'FIX-1',project:'FIX',date:'2026-12-18',minutes:60,summary:'Fixture',segments:[{start:'08:00',minutes:60}]}];
  if(twoDays)plans.push({...plans[0],key:'FIX-2',date:'2026-12-21'});
  const s={job:{owner,calendarRevision:0,status:{},requestIds:{},dates:plans.map(p=>p.date)},state:{user:owner},window:{QuickJiraCompanyCalendar:{refresh:async()=>{},getRevision:()=>0}},$:id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);},P,R,plans:()=>plans,readOccupied:async()=>{reads++;await preflight.promise;return {};},startLogProgress(){},updateLogProgress(){},update(){},freeze(){},createRequestId:()=> 'fixture-speed-123',api:async(path,options)=>{writes++;const b=JSON.parse(options.body);assert.equal(b.exactPlan.length,1);assert(b.date);return {ok:true,transitions:[]};},invalidateHistoryCache(){},invalidateDayAuditCache(){},showToast(){},completeReview(){s.job=null;},loadWorklogHistory:()=>history.promise,renderWorklogHistory(){},finishLogProgress:ok=>{finished=ok;},refreshDashboard(){}};
  vm.createContext(s);vm.runInContext(save,s);const pending=s.save();await new Promise(r=>setImmediate(r));
  assert.equal(reads,twoDays?1:0);
  if(twoDays){assert.equal(writes,0,'Multi-request scope must be checked before any write');preflight.resolve();await new Promise(r=>setImmediate(r));}
  assert.equal(writes,twoDays?2:1);assert(finished,'Show confirmed success while read-only history reload is still held');assert.equal(s.state.calendarMovePending,false);history.resolve();await pending;
 }
 console.log('Batch save DOM: one atomic exact-plan request avoids duplicate client audit; multi-day requests retain full preflight before first write; confirmed success/unlock before held history reload. Server exact-plan guard/rollback covered by batch-plan API suite.');
})().catch(e=>{console.error(e);process.exitCode=1;});
