(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuickJiraSummaryReader=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const shift=(date,n)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
 const span=r=>Math.round((Date.parse(r.end)-Date.parse(r.start))/86400000);
 const lower=size=>size===100?50:size===50?25:size===25?10:1;
 function abort(){const e=Error('Đã ngưng truy vấn. Các phần đã tải được giữ.');e.code='OPERATION_CANCELLED';throw e;}
 function cancelled(e){return e?.status===401||['OPERATION_CANCELLED','STALE_SESSION'].includes(e?.code);}
 function create(part){return {part,nodes:[{part,phase:'timesheet'}]};}
 async function read(saved,{api,active=()=>true,note=()=>{},today,retryWarnings=false}){
   if(retryWarnings)for(const n of saved.nodes)if(n.phase==='done'&&n.data?.items?.some(i=>!i.overtimeKnown||i.isSubtask!==false&&!i.subtaskTypeKnown)){n.phase='timesheet';delete n.data;delete n.legacy;}
   const request=async(n,phase,extra={})=>{
     if(!active())abort();
     note(n.part,phase,extra);
     const data=await api('/api?'+new URLSearchParams({action:'summary-page',from:n.part.start,to:n.part.end,phase,...extra}),{method:'GET',cache:'no-store'});
     if(!active())abort();return data;
   };
   for(let index=0;index<saved.nodes.length;index++){
     const n=saved.nodes[index];if(n.phase==='done')continue;
     if(n.phase==='timesheet'){
       try{
         const d=await request(n,'timesheet');
         if(d.supported){if(!Array.isArray(d.items)||d.truncated||d.skipped?.length)throw Object.assign(Error('Timesheet chưa đầy đủ.'),{status:502});n.data=d;n.phase='done';continue;}
         n.phase='legacy';n.reason=d.reason||'Timesheet không khả dụng.';
       }catch(e){
         if(cancelled(e)||e.status===429)throw e;
         if((e.status===504||!e.status)&&span(n.part)>0){
           const mid=shift(n.part.start,Math.floor(span(n.part)/2));
           saved.nodes.splice(index,1,{part:{start:n.part.start,end:mid},phase:'timesheet'},{part:{start:shift(mid,1),end:n.part.end},phase:'timesheet'});
           index--;continue;
         }
         n.phase='legacy';n.reason=e.message;
       }
     }
     const l=n.legacy ||= {stages:['date',...(today&&n.part.start<=shift(today,1)&&n.part.end>=shift(today,-1)?['recent']:[])],stage:0,cursor:0,size:100,keys:[],seen:new Set(),totals:{},logs:new Map(),current:0};
     while(l.stage<l.stages.length){
       const phase=l.stages[l.stage];let d;
       try{d=await request(n,phase,{startAt:l.cursor,pageSize:l.size});}
       catch(e){
         if(cancelled(e))throw e;
         if((e.status===504||!e.status)&&span(n.part)>0){n.pendingSplit=true;break;}
         if(phase==='date'&&[400,403].includes(e.status)){l.stages[l.stage]='any-date';l.cursor=0;l.pageSeen=new Set();continue;}
         if(e.status!==403&&e.status!==429&&l.size>1){l.size=lower(l.size);continue;}
         throw e;
       }
       if(!Array.isArray(d.keys)||!Number.isSafeInteger(d.total)||!Number.isSafeInteger(d.nextStartAt)||d.nextStartAt!==l.cursor+d.keys.length||d.hasMore&&d.nextStartAt>=d.total||!d.hasMore&&d.nextStartAt!==d.total)throw Error('Jira trả sai phân trang task. Chưa xác nhận đủ dữ liệu.');
       if(l.totals[phase]!==undefined&&l.totals[phase]!==d.total){const e=Error('Danh sách task trên Jira thay đổi trong lúc đọc. Tải lại khoảng này để đối chiếu.');e.code='SUMMARY_CHANGED';delete n.legacy;throw e;}
       l.totals[phase]=d.total;l.pageSeen ||= new Set();
       for(const key of d.keys){if(l.pageSeen.has(key))throw Error('Jira trả lặp task giữa các trang. Chưa xác nhận đủ dữ liệu.');}
       for(const key of d.keys){l.pageSeen.add(key);if(!l.seen.has(key)){l.seen.add(key);l.keys.push(key);}}
       l.cursor=d.nextStartAt;
       if(!d.hasMore){l.stage++;l.cursor=0;l.size=100;l.pageSeen=new Set();}
     }
     if(n.pendingSplit){
       const mid=shift(n.part.start,Math.floor(span(n.part)/2));
       saved.nodes.splice(index,1,{part:{start:n.part.start,end:mid},phase:'legacy'},{part:{start:shift(mid,1),end:n.part.end},phase:'legacy'});
       index--;continue;
     }
     while(l.current<l.keys.length){
       const key=l.keys[l.current],w=l.logs.get(key)||{cursor:0,size:100,items:[],ids:new Set(),details:{}};l.logs.set(key,w);
       let d;
       try{d=await request(n,'logs',{key,startAt:w.cursor,pageSize:w.size});}
       catch(e){if(cancelled(e))throw e;if(e.status!==403&&e.status!==429&&w.size>1){w.size=lower(w.size);continue;}throw e;}
       if(!Array.isArray(d.ids)||!Array.isArray(d.items)||!Number.isSafeInteger(d.total)||!Number.isSafeInteger(d.nextStartAt)||d.nextStartAt!==w.cursor+d.ids.length||d.hasMore&&d.nextStartAt>=d.total||!d.hasMore&&d.nextStartAt!==d.total)throw Error('Jira trả sai trang worklog của '+key+'.');
       if(w.total!==undefined&&w.total!==d.total){l.logs.delete(key);throw Error('Số worklog của '+key+' thay đổi trong lúc đọc. Tải lại phần này để đối chiếu.');}
       if(d.ids.some(id=>w.ids.has(id)))throw Error('Jira trả lặp worklog của '+key+' giữa các trang.');
       w.total=d.total;for(const id of d.ids)w.ids.add(id);
       w.items.push(...d.items);w.details={...w.details,...d.sourceDetails};w.cursor=d.nextStartAt;
       if(!d.hasMore)l.current++;
     }
     n.phase='done';
     const items=[...l.logs.values()].flatMap(w=>w.items);
     n.data={ok:true,items,sourceDetails:{
       metadataError:[...l.logs.values()].some(w=>w.details.metadataError)?'Một số task chưa có phân loại.':undefined,
       metadataMissingKeys:[...l.logs].filter(([,w])=>w.details.metadataError).map(([key])=>key),
       subtaskTypeUnavailable:items.filter(i=>i.isSubtask!==false&&!i.subtaskTypeKnown).length
     }};
   }
   const items=[],seen=new Set(),metadataKeys=[];
   for(const n of saved.nodes)for(const i of n.data.items||[]){const key=i.key+'|'+i.id;if(!seen.has(key)){seen.add(key);items.push(i);}}
   for(const n of saved.nodes)metadataKeys.push(...(n.data.sourceDetails?.metadataMissingKeys||[]));
   return {ok:true,items,skipped:[],truncated:false,source:'resumable-summary',sourceDetails:{
     ...(metadataKeys.length?{metadataError:'Chưa đọc được phân loại một số task.',metadataMissingKeys:[...new Set(metadataKeys)]}:{}),
     subtaskTypeUnavailable:items.filter(i=>i.isSubtask!==false&&!i.subtaskTypeKnown).length
   }};
 }
 return {create,read};
});
