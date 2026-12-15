(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.QuickJiraCalendarSavePolicy=factory();})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 async function readDays(dates,read,isCurrent=()=>true,onProgress=()=>{}){const unique=[...new Set(dates)],results=new Array(unique.length);let cursor=0,done=0,error=null;
  const worker=async()=>{while(!error&&cursor<unique.length){if(!isCurrent())throw Error('Phiên làm việc đã thay đổi.');const index=cursor++;try{results[index]=await read(unique[index]);if(!isCurrent())throw Error('Phiên làm việc đã thay đổi.');onProgress(++done,unique.length);}catch(e){error=e;throw e;}}};
  const settled=await Promise.allSettled(Array.from({length:Math.min(2,unique.length)},worker));if(error)throw error;for(const r of settled)if(r.status==='rejected')throw r.reason;return results;
 }
 function canApply(a,b){return a.user===b.user&&a.revision===b.revision&&a.sequence===b.sequence&&a.scope===b.scope&&!b.pending&&!b.drafts&&!b.readOnly&&!b.hidden;}
 function changesTotals(drafts){return drafts.some(d=>d.original.date!==d.target.date||d.target.targetSeconds!==undefined&&Number(d.target.targetSeconds)!==Number(d.original.timeSpentSeconds??d.original.minutes*60));}
 return {readDays,canApply,changesTotals};
});
