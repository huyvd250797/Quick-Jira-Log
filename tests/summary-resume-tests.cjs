const assert=require('node:assert/strict'),R=require('../lib/summary-reader');
const range={start:'2026-12-01',end:'2026-12-31'};
const fail=(status=504)=>Object.assign(Error('timeout fixture'),{status,code:'SUMMARY_TIMEOUT'});
(async()=>{
 let root=R.create(range),calls=[],blocked=true;
 const mock=async url=>{
   const q=new URL(url,'http://test').searchParams;calls.push(Object.fromEntries(q));const phase=q.get('phase');
   if(phase==='timesheet')return {supported:false};
   const cursor=Number(q.get('startAt')),size=Number(q.get('pageSize'));
   if(phase!=='logs'){
     const total=phase==='recent'?1500:2105,offset=phase==='recent'?2000:0;
     const count=Math.min(size,total-cursor);return {keys:Array.from({length:count},(_,i)=>'T-'+(offset+cursor+i)),total,nextStartAt:cursor+count,hasMore:cursor+count<total};
   }
   const key=q.get('key');if(key==='T-3'&&blocked)throw fail();
   return {ids:[key.slice(2)],items:[{key,id:key.slice(2),date:'2026-12-01',timeSpentSeconds:3600,overtimeKnown:true,overtime:false,isSubtask:false}],total:1,nextStartAt:1,hasMore:false};
 };
 await assert.rejects(()=>R.read(root,{api:mock,today:'2026-12-24'}));
 assert.equal(root.nodes[0].legacy.current,3);
 blocked=false;calls=[];const result=await R.read(root,{api:mock,today:'2026-12-24'});
 assert.equal(result.items.length,3500);assert.equal(new Set(result.items.map(i=>i.id)).size,3500);
 assert(!calls.some(c=>['timesheet','date','recent'].includes(c.phase)));
 assert(!calls.some(c=>['T-0','T-1','T-2'].includes(c.key)));
 assert(result.items.reduce((n,i)=>n+i.timeSpentSeconds,0)===12600000);
 root=R.create(range);let monthly=0,small=0;
 const split=async url=>{const q=new URL(url,'http://t').searchParams;if(q.get('phase')==='timesheet'){
   if((Date.parse(q.get('to'))-Date.parse(q.get('from')))/86400000>7){monthly++;throw fail();}
   small++;return {supported:true,items:[{key:'T-1',id:q.get('from'),date:q.get('from'),timeSpentSeconds:60,overtimeKnown:true,isSubtask:false}]};
 }throw Error('No legacy needed');};
 const splitResult=await R.read(root,{api:split,today:'2026-12-24'});
 assert(monthly>0&&small>=4);assert.equal(root.nodes[0].part.start,range.start);assert.equal(root.nodes.at(-1).part.end,range.end);
 assert.equal(splitResult.items.length,small);const prev=small;await R.read(root,{api:split});assert.equal(prev,small);

 // Continue through >1,000 worklogs and resume at the failed cursor, preserving earlier pages.
 root=R.create({start:'2026-01-01',end:'2026-01-01'});
 let lastBlocked=true,logOffsets=[];
 const manyLogs=async url=>{
  const q=new URL(url,'http://t').searchParams,phase=q.get('phase'),start=Number(q.get('startAt')),size=Number(q.get('pageSize'));
  if(phase==='timesheet')return {supported:false};
  if(phase!=='logs')return {keys:['T-1'],total:1,nextStartAt:1,hasMore:false};
  logOffsets.push(start);if(start===1000&&lastBlocked)throw fail();
  const count=Math.min(size,1001-start);
  return {ids:Array.from({length:count},(_,i)=>String(start+i)),items:Array.from({length:count},(_,i)=>({key:'T-1',id:String(start+i),date:'2026-01-01',timeSpentSeconds:1,overtimeKnown:true,isSubtask:false})),total:1001,nextStartAt:start+count,hasMore:start+count<1001};
 };
 await assert.rejects(()=>R.read(root,{api:manyLogs}));
 lastBlocked=false;logOffsets=[];const paged=await R.read(root,{api:manyLogs});
 assert.deepEqual(logOffsets,[1000]);assert.equal(paged.items.length,1001);assert.equal(paged.items.reduce((n,i)=>n+i.timeSpentSeconds,0),1001);
 // Refuse repeated pages and changing result counts rather than claiming complete.
 root=R.create({start:'2026-01-01',end:'2026-01-01'});
 await assert.rejects(()=>R.read(root,{api:async url=>{const q=new URL(url,'http://t').searchParams;
 if(q.get('phase')==='timesheet')return {supported:false};
 return {keys:['T-1'],total:2,nextStartAt:Number(q.get('startAt'))+1,hasMore:Number(q.get('startAt'))===0};
 }}),/lặp task/);
 await assert.rejects(()=>R.read(R.create(range),{api:mock,active:()=>false}),e=>e.code==='OPERATION_CANCELLED');
 console.log('Resumable reader: 3,500 tasks across >2,000 discovery and >1,200 supplement, overlap dedup, resume after failure without rereading successes, adaptive split coverage, no false completion or late/cancelled merge');
})().catch(e=>{console.error(e);process.exitCode=1});
