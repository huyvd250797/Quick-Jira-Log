'use strict';
window.QuickJiraOperations=(()=>{
 const pending=new Set();let blocked=false,stopped=false;const $=id=>document.getElementById(id);
 function owner(){return String(state.user?.username||'');}
 function storageKey(){return 'qjl:stopped-write:'+owner();}
 function unknown(){try{return sessionStorage.getItem(storageKey())==='1';}catch{return blocked;}}
 function remember(){blocked=true;try{sessionStorage.setItem(storageKey(),'1');}catch{}$('checkStoppedWorkBtn').hidden=false;}
 // Each stop button has a permanent, explicit owner in index.html.
 // Background reads never choose a popup based on focus or create action rows.
 function sync(){
  const log=$('logProgressDialog');
  $('stopLogProgressBtn').hidden=!(log?.open&&state.logProgress?.active);
  const locked=!!state.logProgress?.commitLocked;
  $('stopLogProgressBtn').disabled=locked||stopped;
  $('stopLogProgressBtn').title=locked?'Đang lưu lên Jira; không thể ngưng ở giai đoạn này':'Ngưng trước khi ghi dữ liệu lên Jira';
  $('stopLogProgressBtn').setAttribute('aria-disabled',String(locked||stopped));
  $('checkStoppedWorkBtn').hidden=!(log?.open&&unknown());
  const actions=$('logProgressActions');if(actions)actions.hidden=$('stopLogProgressBtn').hidden&&$('checkStoppedWorkBtn').hidden;
 }
 function begin(path,options,requestId){const method=String(options.method||'GET').toUpperCase(),write=method==='POST'&&/action=(?:worklog|bulk-worklog)(?:&|$)/.test(path);if(method!=='GET'&&!write)return null;if(write&&stopped&&state.logProgress?.active){const e=new Error('Đã ngưng trước khi gửi logwork.');e.code='OPERATION_CANCELLED';throw e;}if(write&&unknown()){const e=new Error('Lượt log trước đã ngưng khi chưa rõ kết quả. Kiểm tra Jira và bấm “Đã kiểm tra Jira” trước khi gửi tiếp.');e.code='RESULT_UNKNOWN';throw e;}
 const preparing=write&&(()=>{try{return JSON.parse(options.body||'{}').operationPhase==='prepare';}catch{return false;}})();
 const controller=new AbortController(),original=options.signal,forward=()=>controller.abort();if(original?.aborted)forward();else original?.addEventListener('abort',forward,{once:true});const op={controller,write:write&&!preparing,requestId,owner:owner()};pending.add(op);sync();return {signal:controller.signal,end(){pending.delete(op);original?.removeEventListener('abort',forward);sync();}};}
 function stopReads(){window.QuickJiraProjectReport?.stop?.();for(const op of pending)if(!op.write)op.controller.abort();sync();showToast('Đã ngưng các truy vấn đang chờ.');}
 function stopLog(){if(!state.logProgress?.active||state.logProgress.commitLocked)return;stopped=true;window.QuickJiraBatch?.requestStop?.();for(const op of pending){if(op.owner!==owner())continue;if(op.write){remember();if(op.requestId)void fetch('/api?action=operation-cancel',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:op.requestId}),keepalive:true}).then(async r=>{const ack=await r.json();if(!ack.distributed)showToast('Đã ngưng chờ. Tín hiệu ngưng chưa đồng bộ được giữa các máy chủ; kiểm tra migration 009 và kết quả trên Jira.');}).catch(()=>showToast('Chưa chuyển được tín hiệu ngưng tới máy chủ. Hãy kiểm tra kết quả trên Jira.'));}op.controller.abort();}
 $('stopLogProgressBtn').disabled=true;showToast(unknown()?'Đã ngưng chờ; cần kiểm tra kết quả lượt cũ trên Jira.':'Đã ngưng; chưa ghi dữ liệu lên Jira.');}
 $('stopLogProgressBtn').onclick=stopLog;$('checkStoppedWorkBtn').onclick=()=>{if(!window.confirm('Chỉ tiếp tục sau khi đã kiểm tra worklog trên Jira, chắc chắn lượt trước đã kết thúc và tránh log lại phần đã có. Boss đã kiểm tra xong?'))return;try{sessionStorage.removeItem(storageKey());}catch{}blocked=false;sync();showToast('Đã xác nhận kiểm tra. Chỉ log phần còn thiếu.');};
 function lockCommit(){
  if(stopped||!state.logProgress?.active){const e=new Error('Đã ngưng trước khi ghi dữ liệu lên Jira.');e.code='OPERATION_CANCELLED';e.status=409;throw e;}
  state.logProgress.commitLocked=true;
  state.logProgress.percent=Math.max(80,state.logProgress.percent||0);
  state.logProgress.phase='Đang gửi và tạo worklog trên Jira';
  sync();if(typeof paintLogProgress==='function')paintLogProgress();
 }
 return {begin,sync,stopReads,stopLog,lockCommit,markUnknown:remember,resetProgress(){stopped=false;$('stopLogProgressBtn').disabled=false;sync();},get stopped(){return stopped;}};
})();
