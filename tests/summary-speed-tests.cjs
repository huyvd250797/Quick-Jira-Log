const assert=require('node:assert/strict'),R=require('../lib/summary-reader');
(async()=>{
const shared=R.shared();let raw=0,meta=0,ot=0,busy=0,peak=0;
const api=async url=>{
const q=new URL(url,'http://fixture').searchParams,p=q.get('phase');
if(p==='timesheet')return {supported:false};
if(p==='metadata'){meta++;return {issues:q.get('keys').split(',').map(key=>({key,project:'T',isSubtask:false}))};}
if(p==='overtime'){ot++;return {items:q.get('ids').split(',').map(id=>({id,overtimeKnown:true,overtime:false}))};}
if(p==='date')return {keys:Array.from({length:100},(_,i)=>'T-'+i),total:100,nextStartAt:100,hasMore:false};
if(p==='logs'){raw++;peak=Math.max(peak,++busy);await new Promise(r=>setTimeout(r,1));busy--;
 const key=q.get('key'),id=key.split('-')[1];return {ids:[id,id+'1000'],total:2,nextStartAt:2,hasMore:false,items:[{key,id,date:'2026-01-10',timeSpentSeconds:3600},{key,id:id+'1000',date:'2026-02-10',timeSpentSeconds:3600}]};}
throw Error(p);
};
const jan=await R.read(R.create({start:'2026-01-01',end:'2026-01-31'}),{api,shared});
const feb=await R.read(R.create({start:'2026-02-01',end:'2026-02-28'}),{api,shared});
assert.equal(raw,100);assert.equal(meta,1);assert.equal(ot,8);
assert.equal(jan.items.length,100);assert.equal(feb.items.length,100);
assert(jan.items.every(i=>i.overtimeKnown&&i.date.startsWith('2026-01')));
assert.equal(jan.items.reduce((s,i)=>s+i.timeSpentSeconds,0)+feb.items.reduce((s,i)=>s+i.timeSpentSeconds,0),720000);
assert(peak>1&&peak<=4);assert(shared.metrics.cacheHits>=100);
console.log('Speed fixture: 200 task/month raw reads -> 100, metadata 200 -> 1 batch, 200 OT records in 8 batches. Exact 200h retained, bounded parallelism and cache hits verified.');
})().catch(e=>{console.error(e);process.exitCode=1});
