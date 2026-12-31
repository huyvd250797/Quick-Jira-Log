const assert=require('node:assert/strict'),sources=require('../lib/calendar-sources'),jira=require('../lib/jira'),cache=require('../lib/calendar-read-cache'),{create}=require('../lib/calendar-reader');
(async()=>{
 const calls=[];let aborted=0;
 const fetchSource=(source,signal)=>new Promise((resolve,reject)=>{calls.push(source);const t=setTimeout(()=>resolve({items:[source]}),source==='legacy'?100:10);signal?.addEventListener('abort',()=>{clearTimeout(t);aborted++;reject(Error('aborted'));},{once:true});});
 const start=Date.now();const result=await sources.read('owner',fetchSource);assert.equal(result.items[0],'timesheet');assert(Date.now()-start<90);assert.equal(aborted,1);calls.length=0;await sources.read('owner',fetchSource);assert.deepEqual(calls,['timesheet']);
 const slowStart=Date.now();const slowWarm=await sources.read('owner',(source,signal)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>resolve({items:[source]}),source==='timesheet'?1500:10);signal.addEventListener('abort',()=>{clearTimeout(t);reject(Error('abort'));},{once:true});}));assert.equal(slowWarm.items[0],'legacy');assert(Date.now()-slowStart<800,'Slow remembered source must not block fallback');
 const ctrl=new AbortController(),pending=sources.read('cancel',fetchSource,{signal:ctrl.signal});ctrl.abort();await assert.rejects(pending,{name:'AbortError'});
 const auth={mode:'basic',username:'u',password:'p'};let count=0;jira.getIssueWorklogs=async()=>{count++;return [{id:'1'}];};
 await cache.read('QA-1',auth);await cache.read('QA-1',auth);assert.equal(count,1);await cache.read('QA-1',{...auth,username:'other'});assert.equal(count,2);cache.invalidate(auth);await cache.read('QA-1',auth);assert.equal(count,3);await cache.read('QA-1',auth,{force:true});assert.equal(count,4);await cache.read('QA-1',auth,{revision:2});assert.equal(count,5);
 const reader=create();let reads=0;const fetchPart=async()=>{reads++;return {items:[{id:'1',key:'QA-1',date:'2027-01-20',minutes:60}],skipped:[],truncated:false};};
 await reader.read({start:'2027-01-01',end:'2027-01-31'},{scope:'u',revision:0,fetchPart});await reader.read({start:'2027-01-18',end:'2027-01-24'},{scope:'u',revision:0,fetchPart});assert.equal(reads,1);
 console.log('Calendar speed: fastest complete source wins and cancels loser, warm source skips race, cancellation, private issue history reuse/invalidation/force/revision, month-to-week zero extra reads passed.');
})().catch(e=>{console.error(e);process.exit(1)});
