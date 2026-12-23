'use strict';
window.QuickJiraWorklogCommit=(()=>{
 function cancelled(){const e=new Error('Đã ngưng; chưa ghi worklog hoặc chuyển trạng thái task trên Jira.');e.code='OPERATION_CANCELLED';e.status=409;return e;}
 function current(prepared){
  if(state.user!==prepared.user||state.logProgress!==prepared.progress||window.QuickJiraOperations?.stopped)throw cancelled();
 }
 async function prepare(path,options,send){
  const user=state.user,progress=state.logProgress;
  const body=JSON.parse(options.body||'{}');
  if(!options.requestId)throw Error('Thiếu mã lượt logwork.');
  const record={path,options,body,user,progress};
  current(record);
  const data=await send(path,{...options,worklogTransport:true,headers:{...options.headers,'X-QJL-Worklog-Phase':'prepare'},body:JSON.stringify({...body,operationPhase:'prepare'})}).catch(error=>{current(record);throw error;});
  current(record);
  if(!data.prepared||!data.preparationToken)throw Error('Chưa xác nhận chuẩn bị an toàn. Hãy cập nhật ứng dụng và thử lại.');
  record.token=data.preparationToken;
  return record;
 }
 async function commit(record,send,report=record.options.onProgress){
  current(record);
  window.QuickJiraOperations.lockCommit();
  const {options,body,path}=record;
  const result=await send(path,{...options,worklogTransport:true,signal:undefined,headers:{...options.headers,'X-QJL-Worklog-Phase':'commit'},onProgress:report,body:JSON.stringify({...body,operationPhase:'commit',preparationToken:record.token})});
  if(!result.commitConfirmed){const e=new Error('Chưa xác nhận đầy đủ kết quả lưu trên Jira. Hãy kiểm tra lịch sử trước khi gửi lại.');e.code='RESULT_UNKNOWN';window.QuickJiraOperations.markUnknown?.();throw e;}
  return result;
 }
 async function execute(path,options,send){return commit(await prepare(path,options,send),send);}
 return {prepare,commit,execute};
})();
