'use strict';
let calendarReadJob=null,calendarLoadHideTimer=0,calendarMonthReturn=false,calendarMonthScroll=0;
const calendarPartitionReader=QuickJiraCalendarReader.create();
function calendarStopRead(closing=false){
 if(calendarReadJob){calendarReadJob.controller.abort();calendarReadJob=null;++state.historySeq;state.historyLoading=false;}
 clearTimeout(calendarLoadHideTimer);$('calendarLoadPanel').hidden=true;
 if(!closing){state.historyError='Đã ngưng tải lịch. Bấm Thử lại để tiếp tục các phần còn thiếu.';renderWorklogHistory();}
}
async function loadCalendarExperience({force=false,preserveCorrection=false}={}){
 const date=$('historyDate').value||vietnamToday();if(!QuickJiraUi.validDate(date)||!state.user)return;
 const range=state.calendarMode==='week'?QuickJiraUi.weekRange(date):QuickJiraUi.monthRange(date);
 if(calendarReadJob)calendarReadJob.controller.abort();
 const controller=new AbortController(),seq=++state.historySeq,user=state.user,target=calendarViewedUser,revision=state.historyRevision;
 const viewport=typeof captureCalendarViewport==='function'?captureCalendarViewport():null;
 const scope=user.username+'|'+(target?.key||'self')+'|'+range.start+'|'+range.end;
 const sameScope=scope===state.calendarReadScope;
 calendarReadJob={controller,seq};clearTimeout(calendarLoadHideTimer);
 const current=()=>seq===state.historySeq&&state.user===user&&state.historyRevision===revision&&!controller.signal.aborted;
 if(!preserveCorrection)closeCorrection({immediate:true});closeCalendarMonthSheet();calendarMonthReturn=false;resetCalendarInteraction();
 state.historyLoading=true;state.historyFailedParts=[];state.historyError='';state.historyNotice='';state.historyItems=[];state.historyLoaded=false;
 $('calendarLoadPanel').hidden=false;$('calendarLoadStop').disabled=false;
 const progress=p=>{if(!current())return;$('calendarLoadPercent').textContent=p.percent+'%';$('calendarLoadBar').style.width=p.percent+'%';$('calendarLoadMeter').setAttribute('aria-valuenow',String(p.percent));$('calendarLoadText').textContent=p.percent===100?'Đã tải đủ lịch':`Đang tải và kiểm tra lịch · ${p.done}/${p.total} ngày`;};
 progress({percent:0,done:0,total:1});renderWorklogHistory();
 try{
  const fetchSource=async (part,source,sourceSignal)=>{
   const request=new AbortController(),onAbort=()=>request.abort();sourceSignal.addEventListener('abort',onAbort,{once:true});
   const timer=setTimeout(()=>request.abort(),25000);
   try{
    const params=new URLSearchParams({action:target?'calendar-history':'worklog-history',date:part.start,endDate:part.end,scope:'calendar-fast',revision:String(revision)});
    if(source==='legacy')params.set('legacy','1');else params.set('fastOnly','1');if(target)params.set('userKey',target.key);if(force)params.set('force','1');
    const response=await fetch('/api?'+params,{credentials:'same-origin',cache:'no-store',signal:request.signal});
    const data=await response.json();if(!response.ok||!data.ok){const e=Error(data.error||'Không đọc được lịch Jira.');e.status=response.status;throw e;}
    if(target&&(data.readOnly!==true||data.viewedUser?.key!==target.key))throw Error('Jira chưa xác nhận đúng người đang xem.');
    if(!QuickJiraCalendarReader.complete(data))throw Error('Nguồn lịch trả chưa đủ dữ liệu.');
    if(target)data.items=data.items.map(x=>({...x,calendarReadOnly:true}));return data;
   }catch(e){if(e instanceof SyntaxError)throw Error('Máy chủ trả phản hồi chưa hợp lệ. Vui lòng thử lại.');if(request.signal.aborted&&!controller.signal.aborted)throw Error('Jira phản hồi chậm, đã chia nhỏ khoảng tải.');throw e;}
   finally{clearTimeout(timer);sourceSignal.removeEventListener('abort',onAbort);}
  };
  const fetchPart=part=>QuickJiraCalendarSources.read(user.username+'|'+(target?.key||'self'),(source,signal)=>fetchSource(part,source,signal),{signal:controller.signal,force});
  const [data]=await Promise.all([
   calendarPartitionReader.read(range,{scope:user.username+'|'+(target?.key||'self'),revision,force,signal:controller.signal,fetchPart,onProgress:p=>progress({...p,percent:Math.min(p.percent,99)})}),
   window.QuickJiraCompanyCalendar?.ensureReady()
  ]);
  if(!current())return;
  state.historyItems=data.items.filter(x=>Number(x.minutes)>0);state.historyLoaded=true;
  state.historyScrollScope=scope;state.calendarReadScope=scope;renderWorklogHistory();progress({percent:100,done:1,total:1});$('calendarLoadStop').disabled=true;
  calendarLoadHideTimer=setTimeout(()=>{if(seq===state.historySeq)$('calendarLoadPanel').hidden=true;},900);
 }catch(e){if(!current())return;controller.abort();state.historyError=e.message||'Không tải được lịch.';state.historyFailedParts=e.failed||[];state.historyLoaded=false;renderWorklogHistory();$('calendarLoadPanel').hidden=true;}
 finally{if(seq===state.historySeq){state.historyLoading=false;calendarReadJob=null;renderWorklogHistory();if(sameScope&&viewport)requestAnimationFrame(()=>{if(seq===state.historySeq)restoreCalendarViewport(viewport);});}}
}
function openCalendarMonthSheet(restore=false){
 if(innerWidth>=900||state.historyLoading||!state.historyLoaded)return;
 $('historyOverlay').classList.add('month-day-open');$('calendarSheetShade').hidden=false;$('calendarDayPanel').setAttribute('role','dialog');$('calendarDayPanel').setAttribute('aria-modal','true');$('calendarDayPanel').scrollTop=restore?calendarMonthScroll:0;$('calendarDayClose').focus({preventScroll:true});
}
function closeCalendarMonthSheet(){ $('historyOverlay').classList.remove('month-day-open');$('calendarSheetShade').hidden=true;$('calendarDayPanel').removeAttribute('role');$('calendarDayPanel').removeAttribute('aria-modal'); }
function calendarMonthOpenItem(item){calendarMonthScroll=$('calendarDayPanel').scrollTop;calendarMonthReturn=$('historyOverlay').classList.contains('month-day-open');closeCalendarMonthSheet();openCorrection(item);}
function calendarMonthAfterCorrection(){if(calendarMonthReturn&&state.calendarMode==='month'&&$('historyOverlay').getAttribute('aria-hidden')==='false'){calendarMonthReturn=false;openCalendarMonthSheet(true);}}
document.addEventListener('DOMContentLoaded',()=>{
 $('calendarLoadStop').addEventListener('click',()=>calendarStopRead());
 $('worklogCorrectionDialog').addEventListener('close',()=>{if(calendarMonthReturn)setTimeout(calendarMonthAfterCorrection,0);});
 $('calendarReadDialog').addEventListener('close',()=>{if(calendarMonthReturn)setTimeout(calendarMonthAfterCorrection,0);});
 $('calendarDayClose').addEventListener('click',closeCalendarMonthSheet);
 $('calendarSheetShade').addEventListener('click',closeCalendarMonthSheet);
 $('calendarDayLog').addEventListener('click',()=>{closeCalendarMonthSheet();openCalendarLog($('historyDate').value,'08:00');});
 document.addEventListener('keydown',e=>{if(e.key==='Tab'&&$('historyOverlay').classList.contains('month-day-open')){const nodes=[...$('calendarDayPanel').querySelectorAll('button:not([disabled])')].filter(x=>x.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}if(e.key==='Escape'&&$('historyOverlay').classList.contains('month-day-open')){e.preventDefault();e.stopImmediatePropagation();closeCalendarMonthSheet();}},true);
 window.addEventListener('blur',()=>{if(typeof calendarGesture!=='undefined'&&calendarGesture)resetCalendarInteraction();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&typeof calendarGesture!=='undefined'&&calendarGesture)resetCalendarInteraction();});
});
