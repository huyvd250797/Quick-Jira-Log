'use strict';
window.QuickJiraBatch=(()=>{
 const P=QuickJiraBatchPlan,R=QuickJiraBatchReview;let job=null,preparing=false,draftKey='';
 const lockedControls=['calendarPrevBtn','calendarNextBtn','calendarTodayBtn','calendarDate','calendarMonthBtn','calendarWeekBtn','calendarViewerBtn','calendarRefreshBtn','historyListViewBtn'];
 const busy=()=>preparing||job?.running;
 function plans(){
  const rows=calendarPreviewItems().filter(x=>x.batchNew),by=new Map();
  for(const x of rows){let p=by.get(x.key);if(!p){p={key:x.key,allowOverlap:job?.approved?.[x.key]===true,project:x.project,description:x.description,summary:x.summary,date:x.date,segments:[]};by.set(x.key,p);}if(p.date!==x.date)throw Error('Một Subtask không được nằm ở hai ngày khác nhau.');p.segments.push({start:x.start,minutes:QuickJiraDrafts.seconds(x)/60});}
  return [...by.values()].map(p=>({...p,minutes:p.segments.reduce((n,s)=>n+s.minutes,0),segments:p.segments.sort((a,b)=>a.start.localeCompare(b.start))}));
 }
 function update(){
  if(!job?.running){$('batchConfirmSave')?.removeAttribute('aria-busy');if($('batchConfirmSave'))$('batchConfirmSave').textContent='Xác nhận log';}
if(!job)return;const rows=plans();$('historySummary').textContent=`${rows.length} Subtask nháp · Giờ đã log được khóa`;job.unused=job.allocationDates.filter(date=>QuickJiraWorkHolidays.isWorkingDay(date)).reduce((n,date)=>n+P.free([...(job.occupied[date]||[]),...rows.filter(p=>p.date===date).flatMap(p=>p.segments.map(s=>({start:s.start,end:P.time(P.minute(s.start)+s.minutes)})))]).reduce((n,s)=>n+s.end-s.start,0),0);const pending=rows.filter(p=>!job.status[p.key]);$('batchPreviewTitle').textContent=`${pending.length} Subtask chưa log${job.unplaced.length?' · '+job.unplaced.length+' chưa xếp':''}`;
  $('batchPreviewState').textContent=[job.auto?'Tự phân bổ: Subtask tạo trước xếp trước · Bù quỹ 8h/ngày':'',job.shiftedDate?'Ngày '+job.sourceDate+' là ngày nghỉ; tự chuyển sang '+job.shiftedDate+' (chưa log).':'',job.skippedDates?.length?'Tự bỏ qua ngày nghỉ: '+job.skippedDates.join(', ')+'. Vẫn kéo tay vào ngày nghỉ được.':'',job.unplaced.length?`${job.unplaced.length} chưa phân bổ: ${job.unplaced.map(x=>x.key+' — '+x.reason).join('; ')}`:'',`${job.reviewDates[0].slice(8,10)}/${job.reviewDates[0].slice(5,7)}–${job.reviewDates.at(-1).slice(8,10)}/${job.reviewDates.at(-1).slice(5,7)}${job.unused?' · Trống '+minutesLabel(job.unused):''}`].filter(Boolean).join(' · ');
  $('batchPreviewSave').textContent='Xác nhận log';
  $('batchPreviewSave').disabled=job.running||!pending.length;$('batchConfirmSave').disabled=job.running||!pending.length;
  $('batchPreviewBack').disabled=job.running;$('batchPreviewBack').textContent='Đóng';$('batchPreviewBack').title='Đóng lịch xem trước';
  $('batchConfirmRows').replaceChildren(...rows.map(p=>{const el=document.createElement('p');el.textContent=`${p.key} · ${logWeekday(p.date)} ${p.date} · ${p.segments.map(s=>s.start+'–'+P.time(P.minute(s.start)+s.minutes)).join(', ')} · ${minutesLabel(p.minutes)} · ${job.status[p.key]||job.errors?.[p.key]||'Chưa log'}${p.allowOverlap?' · ⚠ Xếp trùng đã xác nhận':''}${job.notes?.[p.key] ? ' · '+job.notes[p.key] : ''}`;const link=document.createElement('a');link.href='https://task.ascvn.com.vn/browse/'+encodeURIComponent(p.key);link.textContent=' Mở Jira ↗';link.target='_blank';link.rel='noopener noreferrer';el.append(link);return el;}));
  $('batchConfirmError').textContent=[job.error,job.removed?.length?'Đã bỏ khỏi lịch: '+job.removed.join(', '):'',rows.some(x=>x.allowOverlap)?'⚠ Có lịch xếp trùng đã chấp nhận; khi xác nhận sẽ ghi đúng vị trí này.':'',job.unplaced.length?`${job.unplaced.length} Subtask chưa phân bổ sẽ KHÔNG được log: ${job.unplaced.map(x=>x.key).join(', ')}`:''].filter(Boolean).join(' · ');
 }
 function syncOverlapMarks(accepted=[]){
  for(const hit of accepted)for(const key of [hit.key,hit.with])if(state.historyItems.some(x=>x.batchNew&&x.key===key)&&!job.status[key])job.approved[key]=true;
  const hits=R.collisions(plans(),job.occupied),active=new Set(hits.flatMap(x=>[x.key,x.with]));
  for(const original of state.historyItems.filter(x=>x.batchNew)){
   if(!active.has(original.key))job.approved[original.key]=false;
   original.batchOverlap=job.approved[original.key]===true;
  }
 }
 function reviewOptions(){return {occupied:job.occupied,allowed:job.dates,locked:Object.keys(job.status)};}
 function enrich(proposal){
  const roots=new Map(state.historyItems.filter(x=>x.batchNew).map(x=>[x.key,x]));
  const changes=(proposal.plans||[]).flatMap(p=>{
   const original=roots.get(p.key);if(!original)return [];
   const target={date:p.date,start:p.segments[0].start,targetSeconds:p.minutes*60};
   if(p.segments.length>1)target.segments=p.segments.map(s=>({date:p.date,start:s.start,targetSeconds:s.minutes*60}));
   return QuickJiraDrafts.parts({original,target});
  });
  const swaps=calendarPreviewItems().filter(x=>(proposal.swaps||[]).includes(x.key));
  return {...proposal,batchPlans:proposal.plans,segments:proposal.plans?.[0]?.segments.length>1?proposal.plans[0].segments:null,changes,swaps,swap:swaps[0]||null,inputSignature:JSON.stringify(plans())};
 }
 function proposeMove(item,target,hovered){if(!job)return {problem:'Chưa có lịch xem trước.',changes:[]};return enrich(R.move(plans(),item.key,target,{...reviewOptions(),hovered:hovered?.key}));}
 function proposeResize(item,end){if(!job)return {problem:'Chưa có lịch xem trước.',changes:[]};return enrich(R.resize(plans(),item.key,end,reviewOptions()));}
 function validateDrop(item,proposal){return proposal;}
 function stage(item,target,proposal){
  if(!job||busy()||job.status[item.key])return;
  let drop=proposal?.batchPlans?proposal:target?proposeMove(item,target):proposeResize(item,P.minute(proposal?.changes?.[0]?.end||''));
  if(drop.problem)return calendarFeedback(drop.problem,true);
  if(drop.inputSignature!==JSON.stringify(plans()))return calendarFeedback('Bản nháp đã đổi. Kéo lại để xem vị trí mới.',true);
  if(drop.requiresOverlap){
   returnCalendarHoverPreview();
   const labels=[...new Set(drop.collisions.map(x=>x.key+' ↔ '+x.with))].join(', ');
   if(!window.confirm('Không đủ chỗ để thay thế. Vị trí sẽ xếp trùng: '+labels+'. Các lịch khác được giữ nguyên. Vẫn xếp vào vị trí này ở bản xem trước?'))return;
  }
  if(drop.swaps.length)updateCalendarHoverPreview(null,drop);
  for(const p of drop.batchPlans){
   const original=state.historyItems.find(x=>x.batchNew&&x.key===p.key);if(!original||job.status[p.key])continue;
   const target={date:p.date,start:p.segments[0].start,targetSeconds:p.minutes*60};
   if(p.segments.length>1)target.segments=p.segments.map(s=>({date:p.date,start:s.start,targetSeconds:s.minutes*60}));
   job.approved[p.key]=p.allowOverlap===true;
   original.batchOverlap=p.allowOverlap===true;
   state.calendarDrafts.set(QuickJiraDrafts.key(original),{original,target,status:'pending'});
  }
  syncOverlapMarks(drop.requiresOverlap?drop.collisions:[]);
  calendarKeepHoverOnRender=!!drop.swap;
  try{renderCalendarDrafts();}finally{calendarKeepHoverOnRender=false;}
  if(drop.swap)finishCalendarHoverDrop();else returnCalendarHoverPreview();
  calendarFeedback(drop.requiresOverlap?'Đã xếp trùng ở bản xem trước · Chưa ghi Jira.':drop.swap?'Đã đổi chỗ nhóm lịch · Chưa ghi Jira.':'Đã chỉnh lịch xem trước · Chưa ghi Jira.');
 }
 function openDraft(item){
  if(!job||busy()||!item.batchNew||job.status[item.key])return;
  const p=plans().find(x=>x.key===item.key);if(!p)return;draftKey=item.key;
  $('batchDraftTitle').textContent=p.key;
  $('batchDraftMeta').textContent=p.date+' · '+minutesLabel(p.minutes)+' · '+p.segments.map(s=>s.start+'–'+P.time(P.minute(s.start)+s.minutes)).join(', ');
  $('batchDraftDialog').showModal();
 }
 function removeDraft(){
  if(!job||busy()||job.status[draftKey])return;
  state.historyItems=state.historyItems.filter(x=>!x.batchNew||x.key!==draftKey);
  for(const [id,d] of state.calendarDrafts)if(d.original.key===draftKey)state.calendarDrafts.delete(id);
  job.removed.push(draftKey);delete job.approved[draftKey];$('batchDraftDialog').close();
  syncOverlapMarks();resetCalendarInteraction();renderCalendarDrafts();showToast('Đã bỏ '+draftKey+' khỏi lịch xem trước.');
 }
 function prepProgress(done,total,label){
  const percent=Math.max(0,Math.min(100,Math.round(done/total*100)));
  $('bulkPreviewProgress').hidden=false;$('bulkPreviewPhase').textContent=label;
  $('bulkPreviewPercent').textContent=percent+'%';$('bulkPreviewMeter').setAttribute('aria-valuenow',percent);
  $('bulkPreviewMeter').firstElementChild.style.width=percent+'%';$('bulkLogBtn').textContent='Đang xử lý…';
 }
 async function readOccupied(dates,owner,onProgress=()=>{},preview=false){
  const occupied={};let cursor=0,done=0,reported=0;
  const report=(n,label)=>{if(state.user===owner&&n>reported){reported=n;onProgress(n,label);}};
  if(dates.length>1){
   let data;
   try{data=await api('/api?action=day-audit&dates='+dates.join(',')+'&force=1'+(preview?'&scope=batch-preview':''),{onProgress:event=>{const percent=Math.max(0,Math.min(100,Number(event.percent)||0));report(dates.length*percent/100,event.phase);}});}catch(e){if(e.code==='RESULT_UNKNOWN')e.message='Kết nối đối chiếu bị gián đoạn. Chưa hoàn tất kiểm tra giờ trống; vui lòng thử lại.';if(![400,404,405].includes(e.status))throw e;}
   if(state.user!==owner)throw Error('Tài khoản đã thay đổi.');
   if(data?.days){
    if(!Array.isArray(data.days)||data.days.length!==dates.length||new Set(data.days.map(x=>x.date)).size!==dates.length||data.days.some(x=>!dates.includes(x.date)||!Array.isArray(x.occupied)))throw Error('Chưa đọc được đầy đủ giờ đã log.');
    data.days.forEach(x=>{occupied[x.date]=x.occupied;report(++done);});return occupied;
   }
  }
  await Promise.all(Array.from({length:Math.min(2,dates.length)},async()=>{while(cursor<dates.length){const d=dates[cursor++],data=await api(`/api?action=day-audit&date=${d}&force=1`);if(state.user!==owner)throw Error('Tài khoản đã thay đổi.');if(!Array.isArray(data.occupied))throw Error('Chưa đọc được đầy đủ giờ đã log.');occupied[d]=data.occupied;report(++done);}}));return occupied;
 }
 function auditBlocks(dates, occupied) {
  return dates.flatMap(date => occupied[date].map((slot, i) => ({
   id: `occupied-${date}-${i}`, key: 'ĐÃ LOG', project: '', date, start: slot.start, end: slot.end,
   minutes: P.minute(slot.end) - P.minute(slot.start), summary: 'Giờ đã log trên Jira · Chỉ xem',
   description: 'Giờ đã log trên Jira', calendarReadOnly: true, overtime: false, overtimeKnown: false
  })));
 }
 function detailedBlocks(blocks, items, dates) {
  const logs = items.filter(x => dates.includes(x.date)).map(x => ({ ...x, calendarReadOnly: true }));
  const byDate = new Map(dates.map(date => [date, []]));
  for (const log of logs) byDate.get(log.date).push(log);
  const gaps = blocks.flatMap(block => {
   let ranges = [[P.minute(block.start), P.minute(block.end)]];
   for (const log of byDate.get(block.date)) {
    const start = P.minute(log.start), end = start + Number(log.minutes);
    ranges = ranges.flatMap(([a,b]) => start >= b || end <= a ? [[a,b]] :
     [[a, Math.min(b,start)], [Math.max(a,end), b]].filter(([a,b]) => b > a));
   }
   return ranges.map(([start,end], i) => ({ ...block, id: block.id+'-'+i, start: P.time(start), end: P.time(end), minutes: end-start }));
  });
  return [...logs, ...gaps];
 }
 async function loadPreviewDetails(current, blocks) {
  const dates = current.reviewDates;
  try {
   const data = await api(`/api?action=worklog-history&date=${dates[0]}&endDate=${dates.at(-1)}&force=1`, { silentBusy: true });
   if (!Array.isArray(data.items) || job !== current || state.user !== current.owner || current.running) return;
   const existing = detailedBlocks(blocks, data.items, dates);
   const apply = () => {
    if (job !== current || state.user !== current.owner || current.running) return;
    // Updating calendar nodes during a drag would invalidate its target and pointer state.
    if (calendarGesture || calendarSwapMotion || calendarHoverMotions.size) {
     setTimeout(apply, 100);
     return;
    }
    state.historyItems = [...existing, ...state.historyItems.filter(x => x.batchNew)];
    renderCalendarDrafts();
   };
   apply();
  } catch {
   // The verified occupied blocks are already visible if optional detail loading fails.
  }
 }
 async function prepare(){
  try { await window.QuickJiraCompanyCalendar?.ensureReady(); } catch(e) { showToast(e.message); return; }
  if(busy()||state.bulkSubmitInFlight)return;
  const calendarRevision=window.QuickJiraCompanyCalendar?.getRevision?.()??null;
  if(state.calendarDrafts.size)return showToast('Lưu hoặc bỏ các chỉnh sửa lịch hiện tại trước khi phân bổ.');
  const items=bulkDraftList().map(x=>{const source=state.filterIssues.find(issue=>issue.key===x.key);return {...x,created:x.created||source?.created||'',issueId:x.issueId||source?.id||'',minutes:parseTimeSpentClient(x.timeSpent)};});
  if(!items.length)return showToast('Chọn ít nhất một Subtask.');
  if(!bulkAutoMode() && items.some(x=>x.overtime))return showToast('Phân bổ lịch chỉ dùng giờ thường. Bỏ chọn OT; log OT bằng luồng hiện tại.');
  const mode=bulkPeriodMode(),date=bulkAllocationDate(),owner=state.user;let dates,allocationDates,reviewDates;
  try{
   ({allocationDates,reviewDates}=P.scope(date,mode));
   dates=reviewDates; // Manual review includes all visible days; automatic candidates remain separate.
  }catch(e){return showToast(e.message);}
  preparing=true;$('bulkLogBtn').disabled=true;
  const controls=[...$('bulkCard').querySelectorAll('input,select,button,textarea')].map(el=>[el,el.disabled]);controls.forEach(([el])=>el.disabled=true);
  prepProgress(0,reviewDates.length+2,'Đối chiếu giờ trống');
  const task=QuickJiraBusy.begin('Đang đối chiếu giờ trống',{blocking:false});
  try{
   if(bulkAutoMode()) items.forEach(x=>{x.overtime=false;});
   const occupied=await readOccupied(reviewDates,owner,(done,label)=>{task.update({label:'Đối chiếu giờ trống',done:Math.floor(done),total:reviewDates.length});prepProgress(done,reviewDates.length+2,label||'Đối chiếu '+Math.floor(done)+'/'+reviewDates.length+' ngày');},true);
   prepProgress(reviewDates.length,reviewDates.length+2,'Đang tạo lịch nháp');
   if((window.QuickJiraCompanyCalendar?.getRevision?.()??null)!==calendarRevision)throw Error('Lịch công ty vừa thay đổi. Vui lòng tạo lại lịch xem trước.');
   const result=P.allocate(items,allocationDates,occupied,!bulkAutoMode());
   if(!result.plans.length)throw Error('Không phân bổ được Subtask nào. '+result.unplaced.map(x=>x.key+': '+x.reason).join('; '));
   const snapshot={bulkScroll:$('bulkItems').scrollTop,items:state.historyItems,date:$('historyDate').value,loaded:state.historyLoaded,view:state.historyView,mode:state.calendarMode,title:$('historyTitle').textContent,error:state.historyError,notice:state.historyNotice};
   const existing = auditBlocks(reviewDates, occupied);
   prepProgress(reviewDates.length+1,reviewDates.length+2,'Đang mở lịch xem trước');
   job={calendarRevision,approved:{},removed:[],auto:bulkAutoMode(),mode,dates,allocationDates,reviewDates,sourceDate:date,skippedDates:result.skippedDates,shiftedDate:mode==='day'&&allocationDates[0]!==date?allocationDates[0]:'',occupied,snapshot,owner,unplaced:result.unplaced,unused:result.unused,status:{},requestIds:{},running:false,error:''};
   state.calendarDrafts.clear();
   state.historyItems=[...existing,...result.plans.map((p,i)=>{const original={...p,id:`new-${i}`,start:p.segments[0].start,end:P.time(P.minute(p.segments[0].start)+p.minutes),timeSpentSeconds:p.minutes*60,batchNew:true,overtime:false,overtimeKnown:true};delete original.segments;
    const target={date:p.date,start:original.start,targetSeconds:p.minutes*60,...(p.segments.length>1?{segments:p.segments.map(s=>({date:p.date,start:s.start,targetSeconds:s.minutes*60}))}:{})};
    state.calendarDrafts.set(QuickJiraDrafts.key(original),{original,target,status:'pending'});return original;})];
   closeMobileEditor();closeDesktopEditor();$('bulkCard').classList.add('hidden');
   resetCalendarViewer();state.historyView='calendar';state.calendarMode='week';state.historyLoaded=true;state.historyError='';state.historyNotice='';$('historyDate').value=mode==='day'?allocationDates[0]:dates[0];
   $('historyTitle').textContent='Lịch sắp log';$('historyOverlay').classList.add('batch-preview');$('batchPreviewBar').hidden=false;
   renderWorklogHistory();lockedControls.forEach(id=>{const el=$(id);if(el){el.dataset.batchDisabled=String(el.disabled);el.disabled=true;}});
   openOverlay('historyOverlay','closeHistoryBtn');update();prepProgress(reviewDates.length+2,reviewDates.length+2,'Đã tạo lịch xem trước');
   void loadPreviewDetails(job, existing);
  }catch(e){showToast(e.message);}finally{preparing=false;controls.forEach(([el,disabled])=>{el.disabled=disabled;});$('bulkPreviewProgress').hidden=true;task();updateBulkTotal();}
 }
 async function prepareSingle(payload){
  if(busy()||job||state.calendarDrafts.size)return showToast('Lưu hoặc bỏ nháp hiện tại trước khi tạo lịch mới.');
  preparing=true;const owner=state.user,calendarRevision=window.QuickJiraCompanyCalendar?.getRevision?.()??null;
  const release=QuickJiraBusy.begin('Đang kiểm tra lịch qua giờ nghỉ trưa',{blocking:false});
  try{
   await window.QuickJiraCompanyCalendar?.ensureReady();
   const readyRevision=window.QuickJiraCompanyCalendar?.getRevision?.()??null;
   const date=payload.date,reviewDates=P.scope(date,'week').reviewDates,occupied=await readOccupied(reviewDates,owner);
   if(owner!==state.user)throw Error('Tài khoản đã thay đổi.');
   if((window.QuickJiraCompanyCalendar?.getRevision?.()??null)!==readyRevision)throw Error('Lịch công ty vừa thay đổi. Vui lòng xem trước lại.');
   const duration=parseTimeSpentClient(payload.timeSpent),original={key:payload.key,project:payload.project,summary:state.currentIssueSummary||payload.key,description:payload.description,date,id:'new-single',start:payload.startTime,timeSpentSeconds:duration*60,minutes:duration,batchNew:true,overtime:false,overtimeKnown:true};
   const existing=auditBlocks(reviewDates,occupied),fit=QuickJiraDrafts.fit(original,{date,start:payload.startTime},existing);
   if(fit.problem)throw Error(fit.problem);
   if(fit.changes[0]?.start!==payload.startTime)throw Error('Giờ bắt đầu nằm trong khoảng đã có worklog. Chọn giờ khác.');
   const snapshot={bulkScroll:$('bulkItems').scrollTop,items:state.historyItems,date:$('historyDate').value,loaded:state.historyLoaded,view:state.historyView,mode:state.calendarMode,title:$('historyTitle').textContent,error:state.historyError,notice:state.historyNotice};
   job={single:true,calendarRevision:window.QuickJiraCompanyCalendar?.getRevision?.()??calendarRevision,approved:{},removed:[],auto:false,mode:'day',dates:reviewDates,allocationDates:[date],reviewDates,sourceDate:date,occupied,snapshot,owner,unplaced:[],unused:0,status:{},requestIds:{},running:false,error:''};
   state.calendarDrafts.clear();state.historyItems=[...existing,original];
   const target={date,start:fit.changes[0].start,targetSeconds:duration*60,...(fit.segments?{segments:fit.segments}:{})};
   state.calendarDrafts.set(QuickJiraDrafts.key(original),{original,target,status:'pending'});
   closeCalendarLog({force:true});resetCalendarViewer();state.historyView='calendar';state.calendarMode='week';state.historyLoaded=true;state.historyError='';state.historyNotice='';$('historyDate').value=date;
   $('historyTitle').textContent='Lịch sắp log';$('historyOverlay').classList.add('batch-preview');$('batchPreviewBar').hidden=false;renderWorklogHistory();
   lockedControls.forEach(id=>{const el=$(id);if(el){el.dataset.batchDisabled=String(el.disabled);el.disabled=true;}});openOverlay('historyOverlay','closeHistoryBtn');update();void loadPreviewDetails(job,existing);
   showToast('Đã ráp đủ thời lượng, bỏ qua nghỉ trưa. Có thể kéo nhóm để ráp lại trước khi xác nhận log.');
  }catch(e){showToast(e.message);}finally{preparing=false;release();}
 }
 function review(){if(!job||job.running)return;try{P.validate(plans(),job.occupied,job.dates);job.error='';}catch(e){job.error=e.message;}update();$('batchConfirmDialog').showModal();}
 function freeze(key){for(const x of state.historyItems)if(x.key===key){x.calendarReadOnly=!!job.status[key];x.batchStatus=job.status[key];}for(const d of state.calendarDrafts.values())if(d.original.key===key){d.original.calendarReadOnly=!!job.status[key];d.original.batchStatus=job.status[key];}}
 async function save(){
  if(!job||job.running||job.owner!==state.user)return;
  try { await window.QuickJiraCompanyCalendar?.refresh(); } catch(e) { showToast(e.message); return; }
  if(!job||job.running||job.owner!==state.user)return;
  if((window.QuickJiraCompanyCalendar?.getRevision?.()??null)!==job.calendarRevision)return showToast('Lịch công ty đã thay đổi. Đóng và tạo lại lịch xem trước trước khi xác nhận.');
  const current=job,all=plans(),pending=all.filter(p=>!job.status[p.key]);if(!pending.length)return;
  current.running=true;current.stopRequested=false;current.error='';state.calendarMovePending=true;startLogProgress('bulk',pending.length);updateLogProgress({percent:1,phase:'Đối chiếu giờ trống trước khi log'});update();$('batchConfirmSave').disabled=true;$('batchConfirmSave').setAttribute?.('aria-busy','true');$('batchConfirmSave').textContent='Đang logwork…';
  try{
   const batches=R.saveBatches(pending),saveDates=[...new Set(pending.map(p=>p.date))];
   // One atomic server request already validates all exact segments against a fresh
   // authoritative guard before its first write. Avoid repeating that full read
   // on the client. Multiple requests retain whole-scope preflight before writing.
   const occupied=batches.length===1 ? {} : await readOccupied(saveDates,current.owner,(done,label)=>updateLogProgress({percent:2+done/saveDates.length*13,phase:label||'Đối chiếu giờ trống'}));
   if(current.stopRequested||window.QuickJiraOperations?.stopped)throw Error('Đã ngưng trước khi gửi logwork.');P.validate(pending,occupied,job.dates);
   // Pending blocks which overlap are created in one request/rollback scope.
   // The server can therefore reject every occupied range without exempting old Jira logs.
   // Prepare EVERY group before crossing the irreversible 80% boundary.
   const receipts=new Map();let preparedCount=0;
   if(window.QuickJiraWorklogCommit){
    for(const group of batches){
     if(current.stopRequested||window.QuickJiraOperations?.stopped){const e=new Error('Đã ngưng; chưa ghi dữ liệu lên Jira.');e.code='OPERATION_CANCELLED';e.status=409;throw e;}
     const date=group[0].date,groupKey=date+'|'+group.map(p=>p.key).sort().join('|');
     const requestId=current.requestIds[groupKey]||=createRequestId('batch-plan');
     const body={date,requestId,items:group.map(p=>({key:p.key,project:p.project,timeSpent:p.minutes+'m',description:p.description||p.summary,overtime:false})),confirmOverlaps:group.some(p=>p.allowOverlap===true),exactPlan:group.map(p=>({key:p.key,date:p.date,segments:p.segments,allowOverlap:p.allowOverlap===true}))};
     const receipt=await window.QuickJiraWorklogCommit.prepare('/api?action=bulk-worklog',{method:'POST',requestId,body:JSON.stringify(body),onProgress:event=>updateLogProgress({percent:14+65*(preparedCount+group.length*Math.min(79,Number(event.percent)||0)/79)/pending.length,phase:event.phase})},api);
     receipts.set(group,receipt);preparedCount+=group.length;
    }
   }
   let completed=0;
   for(const group of batches){
    if(current.stopRequested||window.QuickJiraOperations?.stopped){current.error='Đã ngưng. Các nhóm chưa gửi được giữ nguyên.';break;}
    if(state.user!==current.owner)throw Error('Phiên đăng nhập đã thay đổi.');
    const date=group[0].date,groupKey=date+'|'+group.map(p=>p.key).sort().join('|');
    const requestId=current.requestIds[groupKey]||=createRequestId('batch-plan');
    const body={date,requestId,items:group.map(p=>({key:p.key,project:p.project,timeSpent:p.minutes+'m',description:p.description||p.summary,overtime:false})),confirmOverlaps:group.some(p=>p.allowOverlap===true),exactPlan:group.map(p=>({key:p.key,date:p.date,segments:p.segments,allowOverlap:p.allowOverlap===true}))};
    group.forEach(p=>{current.status[p.key]='Đang gửi';freeze(p.key);});update();
    try{
     const onProgress=event=>updateLogProgress({percent:80+19*(completed+group.length*Math.max(0,Math.min(99,Number(event.percent)||0)-80)/19)/pending.length,phase:event.phase||'Đang ghi worklog'});
     const result=receipts.has(group)?await window.QuickJiraWorklogCommit.commit(receipts.get(group),api,onProgress):await api('/api?action=bulk-worklog',{method:'POST',requestId,body:JSON.stringify(body),onProgress});
     completed+=group.length;updateLogProgress({percent:80+19*completed/pending.length,phase:`Đã log ${completed}/${pending.length} Subtask`});
     for(const p of group){const warnings=(result.transitions||[]).filter(x=>x.key===p.key&&x.ok===false).map(x=>x.message||'Chưa chuyển được trạng thái Jira');if(warnings.length)(current.notes||={})[p.key]=warnings.join('; ');current.status[p.key]='Đã log';freeze(p.key);}
    }catch(e){
     const known=[400,403,404,409,422].includes(e.status)&&!e.details?.resultUnknown;
     for(const p of group){if(known){delete current.status[p.key];(current.errors||={})[p.key]='Lỗi, chưa log';}else current.status[p.key]='Cần kiểm tra Jira';freeze(p.key);}
     current.error=`${group.map(p=>p.key).join(', ')}: ${e.message}. ${known?'Nhóm chưa log, có thể chỉnh hoặc xác nhận lại.':'Cả nhóm đã khóa để tránh gửi trùng; kiểm tra Jira trước.'} Các nhóm chưa gửi được giữ lại.`;break;
    }
    invalidateHistoryCache();invalidateDayAuditCache(date);update();
   }
   if(!current.error)showToast(Object.values(current.status).some(x=>x!=='Đã log')?'Đã log phần chưa gửi; vẫn có dòng cần kiểm tra Jira.':'Đã log thành công toàn bộ lịch xem trước.');
  }catch(e){current.error=e.message;}
  finally{
   current.running=false;state.calendarMovePending=false;$('batchConfirmSave').disabled=false;
   if(state.user===current.owner&&job===current){
    const complete=!current.error&&all.every(p=>current.status[p.key]==='Đã log');
    if(complete){
     completeReview(current);
     if(Object.keys(current.notes||{}).length)finishLogProgress(false,{code:'TRANSITION_INCOMPLETE',message:'Worklog đã lưu; một số task chưa cập nhật trạng thái. Xem cảnh báo trong lịch, không log lại giờ đã lưu.'});
     else finishLogProgress(true); // Jira has confirmed every write; history refresh is read-only.
     // Release draft state before reading; the history loader otherwise renders preview again.
     await loadWorklogHistory({quiet:true,force:true});
     if(state.user===current.owner&&Object.keys(current.notes||{}).length){state.historyNotice=[state.historyNotice,'Giờ đã log; một số trạng thái Jira chưa chuyển: '+Object.entries(current.notes).map(([key,note])=>key+' — '+note).join('; ')].filter(Boolean).join(' · ');renderWorklogHistory();}
    }else{renderWorklogHistory();update();}
    if(!complete)finishLogProgress(false,{message:current.error||'Còn dòng cần kiểm tra trên Jira.'});
    void refreshDashboard({force:true});
   }else finishLogProgress(false,{message:'Phiên đăng nhập đã thay đổi.'});
  }
 }
 function completeReview(current){
  resetCalendarInteraction();state.calendarDrafts.clear();job=null;
  $('batchConfirmDialog').close();$('batchDraftDialog').close();
  $('historyOverlay').classList.remove('batch-preview');$('batchPreviewBar').hidden=true;
  $('historyTitle').textContent='Lịch';state.historyItems=[];state.historyLoaded=false;state.historyError='';state.historyNotice='';
  lockedControls.forEach(id=>{const el=$(id);if(el){el.disabled=el.dataset.batchDisabled==='true';delete el.dataset.batchDisabled;}});
  const sent=new Set(Object.keys(current.status));for(const key of sent){state.bulkSelectedKeys.delete(key);state.bulkDrafts.delete(key);}
  state.filterIssues=state.filterIssues.filter(x=>!sent.has(x.key));renderFilterIssues();renderBulkItems();renderWorklogHistory();
 }

 function back(){if(!job||job.running)return;if(!window.confirm('Rời lịch xem trước? Bản nháp chưa log sẽ được bỏ; các worklog đã ghi được giữ nguyên.'))return;
  const current=job,s=job.snapshot;current.running=true;
  resetCalendarInteraction();$('batchConfirmDialog').close();$('batchDraftDialog').close();void exitCalendarFullscreen();
  const overlay=$('historyOverlay');overlay.setAttribute('aria-hidden','true');
  hideAnimated(overlay,()=>{
   job=null;state.calendarDrafts.clear();state.historyItems=s.items;state.historyLoaded=s.loaded;state.historyView=s.view;state.calendarMode=s.mode;state.historyError=s.error;state.historyNotice=s.notice;$('historyDate').value=s.date;$('historyTitle').textContent=s.title;
   lockedControls.forEach(id=>{const el=$(id);if(el){el.disabled=el.dataset.batchDisabled==='true';delete el.dataset.batchDisabled;}});
   overlay.classList.remove('batch-preview');$('batchPreviewBar').hidden=true;unlockOverlayBody();
   // Return to the same editor only after the overlay has finished closing.
   // Never offer successful/uncertain writes in a new allocation.
   for(const [key,status] of Object.entries(current.status)) if(status){state.bulkSelectedKeys.delete(key);state.bulkDrafts.delete(key);}
   const sent=new Set(Object.keys(current.status));state.filterIssues=state.filterIssues.filter(x=>!sent.has(x.key));renderFilterIssues();
   state.bulkCapacitySeq++;state.bulkCapacity={date:'',regularLoggedMinutes:0,loading:false,error:''};
   if(current.single){renderWorklogHistory();openOverlay('historyOverlay','closeHistoryBtn');return;}
   renderBulkItems();showAnimated($('bulkCard'));openMobileEditor('bulkCard');openDesktopEditor('bulkCard');
   requestAnimationFrame(()=>{$('bulkItems').scrollTop=s.bulkScroll;});
   if(bulkPeriodMode()==='day') void loadBulkCapacity({force:true});
  });
 }
 $('batchPreviewSave').addEventListener('click',review);$('batchPreviewBack').addEventListener('click',back);$('batchConfirmSave').addEventListener('click',save);
 $('batchConfirmClose').addEventListener('click',()=>{if(!job?.running)$('batchConfirmDialog').close();});$('batchConfirmDialog').addEventListener('cancel',e=>{if(job?.running)e.preventDefault();});
 $('batchDraftClose').addEventListener('click',()=>$('batchDraftDialog').close());$('batchDraftRemove').addEventListener('click',removeDraft);
 return {requestStop(){if(job)job.stopRequested=true;},prepare,prepareSingle,review,back,save,update,validateDrop,proposeMove,proposeResize,stage,openDraft,removeDraft,clearOnLogout(){if(job){$('batchDraftDialog').close();$('historyTitle').textContent=job.snapshot.title;lockedControls.forEach(id=>{const el=$(id);if(el){el.disabled=el.dataset.batchDisabled==='true';delete el.dataset.batchDisabled;}});job.running=false;job=null;state.calendarDrafts.clear();$('historyOverlay').classList.remove('batch-preview');$('batchPreviewBar').hidden=true;$('batchConfirmDialog').close();}},get canSave(){return !!job&&!job.running&&plans().some(p=>!job.status[p.key]);},get active(){return !!job;},get running(){return busy();},get job(){return job;}};
})();
