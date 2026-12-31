/* Bounded, retryable calendar reads. Completed partitions are retained, never partial totals. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuickJiraCalendarReader=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const shift=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
 const length=r=>Math.round((Date.parse(r.end)-Date.parse(r.start))/86400000)+1;
 function partitions(range){const out=[];for(let d=range.start;d<=range.end;){const next=new Date(d+'T00:00:00Z');next.setUTCMonth(next.getUTCMonth()+1,1);const end=shift(next.toISOString().slice(0,10),-1);out.push({start:d,end:end<range.end?end:range.end});d=shift(end,1);}return out;}
 function complete(d){return Array.isArray(d?.items)&&d.items.every(x=>x&&x.id&&x.key&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(Number(x.minutes))&&Number(x.minutes)>0)&&!d.truncated&&!d.skipped?.length&&!d.sourceDetails?.metadataError;}
 function create(){const cache=new Map();
  async function read(range,{scope,revision,force=false,signal,fetchPart,onProgress=()=>{}}){
   const prefix=scope+'|'+revision+'|',total=length(range),failed=[];let done=0,active=0;const waiting=[];
   async function limited(r){while(active>=2){await new Promise(resolve=>waiting.push(resolve));check();}check();active++;try{return await fetchPart(r,signal);}finally{active--;waiting.shift()?.();}}
   if(force)for(const k of cache.keys())if(k.startsWith(prefix))cache.delete(k);
   const check=()=>{if(signal?.aborted){const e=Error('Đã ngưng tải lịch.');e.name='AbortError';throw e;}};
   const report=()=>onProgress({percent:Math.min(99,Math.floor(done/total*100)),done,total});
   async function part(r){check();const key=prefix+r.start+'|'+r.end,old=cache.get(key);
    if(!force)for(const [otherKey,entry]of cache){const dates=otherKey.slice(prefix.length).split('|');if(otherKey.startsWith(prefix)&&dates[0]<=r.start&&dates[1]>=r.end&&Date.now()-entry.at<60000&&complete(entry.data)){done+=length(r);report();return {...entry.data,items:entry.data.items.filter(x=>x.date>=r.start&&x.date<=r.end)};}}

    if(old&&Date.now()-old.at<60000){done+=length(r);report();return old.data;}
    let data,error;
    for(let attempt=0;attempt<2;attempt++){
     check();try{data=await limited(r);if(!complete(data))throw Error('Jira trả thiếu dữ liệu.');error=null;break;}
     catch(e){check();if([401,403].includes(e.status))throw e;error=e;if(e.status===409)r={...r,legacy:true};if(e.status===409||length(r)>1)break;}
    }
    if(error){if(length(r)>1){const mid=shift(r.start,Math.floor(length(r)/2)-1);const [a,b]=await Promise.all([part({start:r.start,end:mid,legacy:r.legacy}),part({start:shift(mid,1),end:r.end,legacy:r.legacy})]);return {items:[...(a?.items||[]),...(b?.items||[])]};}
     failed.push({...r,error:error.message||'Không đọc được Jira'});return {items:[]};}
    check();cache.set(key,{at:Date.now(),data});if(cache.size>180)cache.delete(cache.keys().next().value);done+=length(r);report();return data;
   }
   signal?.addEventListener('abort',()=>{while(waiting.length)waiting.shift()();},{once:true});
   report();const tasks=partitions(range),results=new Array(tasks.length);let cursor=0;
   await Promise.all(Array.from({length:Math.min(2,tasks.length)},async()=>{while(cursor<tasks.length){const i=cursor++;results[i]=await part(tasks[i]);}}));check();
   if(failed.length){const e=Error('Chưa tải đủ lịch. Đã giữ các phần thành công; bấm Thử lại để tải phần lỗi.');e.failed=failed;throw e;}
   const seen=new Map();for(const d of results)for(const item of d.items){if(item.date<range.start||item.date>range.end)continue;const id=item.key+'|'+item.id;if(!item.id||!item.key)throw Error('Worklog thiếu định danh; chưa hiển thị lịch.');if(seen.has(id)&&JSON.stringify(seen.get(id))!==JSON.stringify(item))throw Error('Worklog thay đổi khi đang tải; bấm tải lại.');seen.set(id,item);}
   onProgress({percent:100,done:total,total});return {items:[...seen.values()],skipped:[],truncated:false,sourceDetails:{},complete:true};
  }
  return {read,clear:()=>cache.clear()};
 }
 return {create,partitions,complete};
});
