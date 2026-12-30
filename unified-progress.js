'use strict';
// Visual estimates never replace authoritative progress or business totals.
window.QuickJiraProgress=(()=>{
 const bindings=[['logProgressMeter','logProgressPercent'],['dataLoadingMeter','dataLoadingPercent'],['filterLoadMeter','filterLoadPercent'],['bulkPreviewMeter','bulkPreviewPercent'],['appUpdateMeter','appUpdatePercent'],['calendarLoadMeter','calendarLoadPercent']];
 const values=new WeakMap();let last=0;
 function estimate(previous,actual,seconds){if(actual>=100)return 100;if(actual<0)return 0;return Math.min(99,Math.max(actual,previous)+(99-Math.max(actual,previous))*(1-Math.exp(-seconds/35)));}
 function paint(now){if(now-last>=100){const dt=Math.min(1,(now-last)/1000);last=now;
 for(const [id,label]of bindings){const meter=document.getElementById(id);if(!meter||!meter.getClientRects().length||meter.closest('[hidden],.hidden')){if(meter)values.delete(meter);continue;}
 const actual=Number(meter.getAttribute('aria-valuenow'))||0;
 const active=id==='calendarLoadMeter' ? (typeof state!=='undefined'&&state.historyLoading) : id==='logProgressMeter' ? (typeof state!=='undefined'&&state.logProgress?.active) : id==='appUpdateMeter' ? document.getElementById('appUpdateBtn')?.disabled : true;
 if(!active&&actual<100){meter.classList.remove('qjl-progress-running');values.delete(meter);continue;}
 const old=values.get(meter);const v=actual>=100?100:Math.min(id==='logProgressMeter'&&typeof state!=='undefined'&&!state.logProgress?.commitLocked&&actual<100?79:99,estimate(!old||actual<old.actual?actual:old.visual,actual,dt));values.set(meter,{actual,visual:v});
 meter.classList.toggle('qjl-progress-running',actual<100);meter.dataset.estimated=actual<100?'true':'false';
 const bar=meter.firstElementChild;if(bar)bar.style.width=v+'%';const text=document.getElementById(label);if(text)text.textContent=Math.floor(v)+'%'+(id==='calendarLoadMeter'&&actual<100?' ước tính':'');
 meter.setAttribute('aria-valuetext',actual>=100?'Hoàn tất':`Đang xử lý · khoảng ${Math.floor(v)}%`);
 }
 for(const track of document.querySelectorAll('[data-task-progress]')){
 const active=track.dataset.running==='true',actual=Number(track.dataset.actual)||0,old=values.get(track);
 const v=active?estimate(!old||actual<old.actual?actual:old.visual,Math.min(98,actual),dt):actual;
 values.set(track,{actual,visual:v});track.classList.toggle('qjl-progress-running',active);
 if(track.firstElementChild)track.firstElementChild.style.width=v+'%';
 const label=track.previousElementSibling?.querySelector('[data-task-percent]');if(label)label.textContent=Math.floor(v)+'%'+(active?' ước tính':'');
 const bubble=track.closest('.background-task-pill');if(active&&bubble){const b=bubble.querySelector('.background-dock-meter b');if(b)b.textContent=Math.floor(v)+'%';const copy=bubble.querySelector('.background-task-copy small');if(copy)copy.textContent=copy.textContent.replace(/\d+%/,Math.floor(v)+'%');}
 }
 }requestAnimationFrame(paint);}
 let timer;const dialog=document.createElement('dialog');dialog.id='operationCompleteDialog';dialog.setAttribute('aria-label','Cập nhật thành công');dialog.innerHTML='<button type="button" class="text-btn" aria-label="Đóng">×</button><strong class="operation-complete-check">✓</strong><h2>Đã cập nhật thành công</h2><strong>100%</strong><div class="log-progress-meter"><span style="width:100%"></span></div>';
 document.body.append(dialog);const close=()=>{clearTimeout(timer);dialog.close();};dialog.querySelector('button').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 function success(message='Đã cập nhật thành công'){clearTimeout(timer);dialog.setAttribute('aria-label',message);dialog.querySelector('h2').textContent=message;if(!dialog.open)dialog.showModal();timer=setTimeout(close,1000);}
 requestAnimationFrame(paint);
 try{if(sessionStorage.getItem('qjl-update-confirmed')){sessionStorage.removeItem('qjl-update-confirmed');success('Đã cập nhật ứng dụng thành công');}}catch{}
 return {estimate,success};
})();
