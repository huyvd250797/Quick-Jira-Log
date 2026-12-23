'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,open:true,style:{},setAttribute(){}});return nodes.get(id)};
const s={window:null,document:{getElementById:get},state:{user:{username:'fixture'},logProgress:{active:true,percent:1,commitLocked:false}},
 sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},AbortController,showToast(){},paintLogProgress(){},confirm:()=>false};
s.window=s;vm.createContext(s);
for(const file of ['operation-control.js','worklog-submit.js'])vm.runInContext(fs.readFileSync(file,'utf8'),s);
const O=s.QuickJiraOperations,C=s.QuickJiraWorklogCommit;
const opts={method:'POST',requestId:'boundary-client-001',body:JSON.stringify({date:'2026-12-23',requestId:'boundary-client-001'})};
(async()=>{
 let resolve,stages=[];
 const send=async(p,o)=>{stages.push(JSON.parse(o.body).operationPhase);await new Promise(r=>resolve=r);return {prepared:true,preparationToken:'fixture'}};
 const running=C.execute('/api?action=worklog',opts,send);await Promise.resolve();O.stopLog();resolve();
 await assert.rejects(running,e=>e.code==='OPERATION_CANCELLED');assert.deepEqual(stages,['prepare']);assert(!s.state.logProgress.commitLocked);
 s.state.logProgress={active:true,percent:0,commitLocked:false};O.resetProgress();stages=[];
 const result=await C.execute('/api?action=worklog',opts,async(p,o)=>{
  const body=JSON.parse(o.body);stages.push(body.operationPhase);
  if(body.operationPhase==='prepare')return {prepared:true,preparationToken:'fixture'};
  assert.equal(s.state.logProgress.percent,80);assert.equal(get('stopLogProgressBtn').disabled,true);
  O.stopLog();assert.equal(O.stopped,false,'Programmatic late stop is ignored');
  return {ok:true,commitConfirmed:true};
 });
 assert(result.ok);assert.deepEqual(stages,['prepare','commit']);
 // Preparation finishing after a new operation starts must never commit.
 s.state.logProgress={active:true,percent:0,commitLocked:false};O.resetProgress();stages=[];
 const late=C.execute('/api?action=worklog',opts,send);await Promise.resolve();s.state.logProgress={active:true,percent:0,commitLocked:false};resolve();
 await assert.rejects(late,e=>e.code==='OPERATION_CANCELLED');assert.deepEqual(stages,['prepare']);
 const app=fs.readFileSync('app.js','utf8'),part=app.slice(app.indexOf('function updateLogProgress('),app.indexOf('function paintLogProgress('));
 vm.runInContext(part,s);s.state.logProgress={active:true,percent:3,commitLocked:false};s.updateLogProgress({percent:99});assert.equal(s.state.logProgress.percent,79);
 s.state.logProgress.commitLocked=true;s.updateLogProgress({percent:95});assert.equal(s.state.logProgress.percent,95);
 // Exercise the actual animation paint loop over 200 simulated seconds.
 let paint;const meter={...get('meter'),firstElementChild:{style:{}},classList:{toggle(){}},dataset:{},getClientRects:()=>[{}],closest:()=>null,getAttribute:()=> '5'};
 const label={};const dialog={querySelector:()=>({}),addEventListener(){},setAttribute(){}};
 const p={window:{},state:{logProgress:{active:true,commitLocked:false}},document:{getElementById:id=>id==='logProgressMeter'?meter:id==='logProgressPercent'?label:null,querySelectorAll:()=>[],createElement:()=>dialog,body:{append(){}}},WeakMap,Math,Number,setTimeout,clearTimeout,sessionStorage:{getItem:()=>null},requestAnimationFrame:fn=>paint=fn};
 vm.createContext(p);vm.runInContext(fs.readFileSync('unified-progress.js','utf8'),p);
 for(let now=100;now<200000;now+=100)paint(now);
 assert.equal(label.textContent,'79%','Visual estimate never crosses the commit boundary');
 let completion;
 s.finishLogProgress=(ok,error)=>{completion={ok,error}};
 vm.runInContext(app.slice(app.indexOf('function finishWorklogResult('),app.indexOf('function finishLogProgress(')),s);
 s.finishWorklogResult({commitConfirmed:true,transition:{ok:false}});
 assert.equal(completion.ok,false);assert.equal(completion.error.code,'TRANSITION_INCOMPLETE');
 s.finishWorklogResult({commitConfirmed:true,transitions:[{ok:true}]});assert.equal(completion.ok,true);
 console.log('Boundary UI: accepted stop prevents commit; lock/disable precedes commit; late stop ignored; late response isolated; actual and animated preparation capped at79 passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
