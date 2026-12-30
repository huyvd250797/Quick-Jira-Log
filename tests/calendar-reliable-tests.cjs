const assert=require('node:assert/strict'),{create,partitions}=require('../lib/calendar-reader'),M=require('../lib/calendar-month-model');
const log=(date,id='1',extra={})=>({id,key:'EPU01-'+id,date,minutes:480,overtimeKnown:true,overtime:false,...extra});
(async()=>{
 const range={start:'2026-12-28',end:'2027-01-03'};assert.equal(partitions(range).length,2);
 let fail=true,calls=[],active=0,peak=0;const reader=create(),percent=[];
 const fetchPart=async r=>{calls.push(r.start+'|'+r.end);active++;peak=Math.max(peak,active);try{await new Promise(r=>setTimeout(r,2));if(r.start!==r.end){const e=Error('split');e.status=409;throw e;}if(r.start==='2027-01-01'&&fail)throw Error('offline');return {items:[log(r.start,r.start)],skipped:[],truncated:false};}finally{active--;}};
 const opts={scope:'a',revision:0,fetchPart,onProgress:p=>percent.push(p.percent)};
 await assert.rejects(reader.read(range,opts),e=>e.failed.length===1);assert(peak<=2);assert(!percent.includes(100));
 const successful=calls.filter(x=>!x.startsWith('2027-01-01')).length;fail=false;calls=[];percent.length=0;
 const result=await reader.read(range,opts);assert.equal(result.items.length,7);assert.equal(calls.filter(x=>x.split('|')[0]===x.split('|')[1]&&!x.startsWith('2027-01-01')).length,0);assert.equal(percent.at(-1),100);assert(percent.every((v,i)=>!i||v>=percent[i-1]));assert(successful>0);
 // Other account and mutation revisions do not reuse completed cache.
 calls=[];await reader.read(range,{...opts,scope:'b'});assert(calls.length>0);calls=[];await reader.read(range,{...opts,revision:1});assert(calls.length>0);
 // Cancellation wakes the queue and never returns a completed result.
 const ctrl=new AbortController();let returned=false;
 const pending=create().read(range,{scope:'cancel',revision:0,signal:ctrl.signal,fetchPart:async r=>{await new Promise(resolve=>setTimeout(resolve,5));if(r.start!==r.end){const e=Error('split');e.status=409;throw e;}await new Promise(resolve=>setTimeout(resolve,10));return {items:[log(r.start)]};}}).then(()=>returned=true);
 setTimeout(()=>ctrl.abort(),12);await assert.rejects(pending,{name:'AbortError'});assert(!returned);
 const bad=create();await assert.rejects(bad.read({start:'2027-01-01',end:'2027-01-01'},{scope:'x',revision:0,fetchPart:async()=>({items:[],truncated:true})}),e=>e.failed.length===1);
 const day='2027-01-20';let m=M.day([log(day)],day,480);assert(m.complete);m=M.day([log(day,'1',{minutes:360}),log(day,'2',{minutes:120,overtime:true})],day,480);assert(!m.complete);assert.equal(m.regular,360);assert.equal(m.overtime,120);
 assert(!M.day([log(day)],day,0).complete);assert(!M.day([log(day),log(day,'2',{overtimeKnown:false})],day,480).complete);
 console.log('Calendar reliable: month boundaries, two-read concurrency, partial retention/retry, cancellation, account/revision isolation, incomplete rejection, normal vs OT/unknown and holiday checks passed.');
})().catch(e=>{console.error(e);process.exit(1)});
