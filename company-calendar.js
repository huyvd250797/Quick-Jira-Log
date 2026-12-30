/* Shared company calendar. Server remains authoritative; no privileged key in browser. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),H=window.QuickJiraWorkHolidays;
 let user=null,epoch=0,data=null,pending=null,busy=false,loadedAt=0,modalOrigin=null;
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function request(options={}){
  const response=await fetch('/api?action=company-calendar',{credentials:'same-origin',cache:'no-store',...options,...(options.method==='POST'?{}:{signal:AbortSignal.timeout(8000)}),headers:{'Content-Type':'application/json'}}).catch(e=>{if(['TimeoutError','AbortError'].includes(e.name))throw Error('Đồng bộ lịch công ty quá thời gian chờ. Bấm thử lại để tiếp tục.');throw e;});
  const value=await response.json();if(!response.ok||!value.ok)throw Error(value.error||'Chưa tải được lịch công ty.');if(value.schemaVersion!==1||!Array.isArray(value.overrides))throw Error('Cần chạy migration 008 cho lịch công ty.');return value;
 }
 function openManager(){
  if(!user||!data?.canEdit||$('companyCalendarDialog').open)return;
  const sheet=$('settingsOverlay').querySelector('.settings-sheet');
  modalOrigin={source:document.activeElement,top:sheet?.scrollTop||0,left:sheet?.scrollLeft||0};
  $('companyCalendarDialog').showModal();$('companyCalendarBody').scrollTop=0;
  $('companyCalendarClose').focus({preventScroll:true});
  void refresh().catch(()=>{});
 }
 function closeManager({restoreFocus=true}={}){
  const dialog=$('companyCalendarDialog'),origin=modalOrigin;modalOrigin=null;
  if(dialog.open)dialog.close();
  if(!restoreFocus||!origin)return;
  requestAnimationFrame(()=>{
   if(dialog.open||$('settingsOverlay').getAttribute('aria-hidden')!=='false')return;
   const sheet=$('settingsOverlay').querySelector('.settings-sheet');
   if(sheet){sheet.scrollTop=origin.top;sheet.scrollLeft=origin.left;}
   const source=origin.source?.isConnected?origin.source:$('companyCalendarOpen');source.focus({preventScroll:true});
  });
 }
 function status(text){$('companyCalendarStatus').textContent=text;}
 function render(){
  if(!$('companyCalendarSection'))return;
  $('companyCalendarSection').hidden=!data?.canEdit;
  $('companyCalendarOpen').disabled=!data?.canEdit;
  $('companyCalendarOpen').textContent=data?.canEdit?'Quản lý lịch làm việc công ty':'Xem lịch làm việc công ty';
  $('companyCalendarForm').hidden=!data?.canEdit;
  $('companyCalendarAccess').textContent=data?.canEdit?'Quản trị lịch chung':'Chỉ xem';
  $('companyCalendarSave').disabled=busy||!data;
  $('companyCalendarReload').disabled=busy;
  const year=$('companyCalendarYear').value;
  const rows=data?.overrides.filter(x=>x.date.startsWith(year))||[];
  $('companyCalendarList').innerHTML=data?(rows.length?rows.map(row=>`<li><span><strong>${esc(row.date.split('-').reverse().join('/'))} · ${row.kind==='working'?'Làm bù':'Nghỉ bổ sung'}</strong><small>${esc(row.note)}</small></span>${data.canEdit?`<span class="company-calendar-row-actions"><button type="button" class="text-btn" data-edit="${esc(row.date)}">Sửa</button><button type="button" class="text-btn" data-reset="${esc(row.date)}">Xóa</button></span>`:''}</li>`).join(''):'<li>Chưa có điều chỉnh trong năm này.</li>'):'<li>Chưa tải được lịch chung.</li>';
  $('companyCalendarDefaults').textContent=H.list(Number(year)).map(x=>x.date.split('-').reverse().join('/')+' · '+x.name).join('\n');
  $('companyCalendarList').querySelectorAll('[data-edit]').forEach(btn=>btn.addEventListener('click',()=>{
   const row=data.overrides.find(x=>x.date===btn.dataset.edit);$('companyCalendarStart').value=row.date;$('companyCalendarEnd').value=row.date;$('companyCalendarKind').value=row.kind;$('companyCalendarNote').value=row.note;$('companyCalendarBody').scrollTop=0;$('companyCalendarStart').focus({preventScroll:true});
  }));
  $('companyCalendarList').querySelectorAll('[data-reset]').forEach(btn=>btn.addEventListener('click',()=>{
   const row=data.overrides.find(x=>x.date===btn.dataset.reset);$('companyCalendarStart').value=row.date;$('companyCalendarEnd').value=row.date;$('companyCalendarKind').value='reset';$('companyCalendarNote').value='';status('Bấm Lưu để xóa điều chỉnh ngày '+row.date+' và trở về lịch mặc định.');$('companyCalendarBody').scrollTop=0;$('companyCalendarStart').focus({preventScroll:true});
  }));
 }
 function apply(value){if(data&&value.revision<data.revision)return;const changed=!data||value.revision!==data.revision;data=value;loadedAt=Date.now();H.setOverrides(value.overrides);render();if(changed)document.dispatchEvent(new CustomEvent('qjl:company-calendar-changed'));}
 async function refresh(){
  if(!user)return;if(pending)return pending;
  const token=epoch;status('Đang tải lịch công ty…');
  const job=(async()=>{try{const value=await request();if(token!==epoch)return;apply(value);status('Đã đồng bộ lịch chung · phiên bản '+value.revision+'.');return value;}
   catch(e){if(token===epoch){status(e.message);loadedAt=0;render();}throw e;}})();pending=job;
  try{return await job;}finally{if(pending===job)pending=null;}
 }
 async function ensureReady(){if(!user)return;if(pending)await pending;if(!data||Date.now()-loadedAt>30000)await refresh();if(!data)throw Error('Chưa đồng bộ lịch công ty.');}
 function setAccount(next){if(!next||next.username!==user?.username)closeManager({restoreFocus:false});user=next;epoch++;busy=false;data=null;pending=null;loadedAt=0;H.setOverrides([]);render();if(user)void refresh().catch(()=>{});}
 async function save(event){event.preventDefault();if(busy||!data?.canEdit)return;busy=true;render();const token=epoch;
  try{const value=await request({method:'POST',body:JSON.stringify({start:$('companyCalendarStart').value,end:$('companyCalendarEnd').value,kind:$('companyCalendarKind').value,note:$('companyCalendarNote').value,revision:data.revision})});if(token!==epoch)return;$('companyCalendarYear').value=$('companyCalendarStart').value.slice(0,4);apply(value);status('Đã lưu và đồng bộ lịch công ty. Các thông báo chưa gửi đã được tính lại.');document.dispatchEvent(new CustomEvent('qjl:calendar-saved'));}
  catch(e){if(token===epoch)status(e.message);}finally{if(token===epoch){busy=false;render();}}
 }
 const currentYear=new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
 $('companyCalendarYear').value=currentYear;
 $('companyCalendarStart').value=$('companyCalendarEnd').value=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
 $('companyCalendarYear').addEventListener('change',()=>{const y=Number($('companyCalendarYear').value);if(!Number.isInteger(y)||y<1900||y>2199)$('companyCalendarYear').value=currentYear;render();});
 $('companyCalendarOpen').addEventListener('click',openManager);
 $('companyCalendarClose').addEventListener('click',()=>closeManager());
 $('companyCalendarDialog').addEventListener('cancel',event=>event.preventDefault());
 $('companyCalendarDialog').addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();}});
 $('companyCalendarForm').addEventListener('submit',save);
 $('companyCalendarReload').addEventListener('click',()=>void refresh().catch(()=>{}));
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&user)void refresh().catch(()=>{});});
 // Shared updates appear without reload; never overwrite a draft form or steal focus.
 setInterval(()=>{if(user&&document.visibilityState==='visible'&&!busy)void refresh().catch(()=>{});},60000);
 window.QuickJiraCompanyCalendar={setAccount,refresh,ensureReady,openManager,closeManager,getRevision:()=>data?.revision??null,isReady:()=>!!data&&Date.now()-loadedAt<=30000};
 render();
})();
