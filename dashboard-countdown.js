'use strict';
(()=>{
 const api=window.QuickJiraEventCountdown,card=document.getElementById('dashboardCard'),row=document.getElementById('dashboardEventCountdown');
 if(!api||!card||!row)return;
 const label=document.getElementById('dashboardEventName'),value=document.getElementById('dashboardEventTime');
 const clock=api.createClock();let timer=0,nextEvent=null,preferences=null,lookupDay='',lastSync=-Infinity,syncing=false;
 function invalidate(){lookupDay='';nextEvent=null;}
 function paint(){
  if(document.hidden||card.classList.contains('hidden'))return;
  const now=clock.now(),today=window.QuickJiraSeasonal.today(now);
  if(today!==lookupDay){preferences=window.QuickJiraSeasonalThemes?.preferences;nextEvent=api.nearest(now,preferences);lookupDay=today;}
  row.hidden=!nextEvent;if(!nextEvent)return;
  const name=nextEvent.displayNames.join(' · '),parts=api.splitRemaining(nextEvent.at,now);
  const text=nextEvent.isToday?'Hôm nay':`Còn ${parts.days} ngày ${parts.hours} giờ ${parts.minutes} phút ${parts.seconds} giây nữa`;
  if(label.textContent!==name+': ')label.textContent=name+': ';
  if(value.textContent!==text)value.textContent=text;
  row.title=`${nextEvent.date.split('-').reverse().join('/')} · 00:00, giờ Việt Nam (UTC+7) · ${clock.synced?'Đã đồng bộ giờ máy chủ':'Đang dùng giờ thiết bị'}`;
 }
 function tick(){clearTimeout(timer);paint();if(!document.hidden&&!card.classList.contains('hidden'))timer=setTimeout(tick,1000-(clock.now()%1000)+8);}
 async function sync(force=false){
  if(syncing||document.hidden||card.classList.contains('hidden')||navigator.onLine===false||!force&&performance.now()-lastSync<900000)return;
  syncing=true;const started=performance.now(),abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),5000);
  try{
   const response=await fetch('/api?action=clock',{method:'GET',cache:'no-store',credentials:'omit',signal:abort.signal});
   if(!response.ok)return;
   const data=await response.json();
   if(data.ok&&clock.accept(data.nowMs,started,performance.now())){lastSync=performance.now();invalidate();tick();}
  }catch{}finally{clearTimeout(timeout);syncing=false;}
 }
 function wake(){tick();void sync();}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){invalidate();void sync(true);}wake();});
 window.addEventListener('pageshow',()=>{invalidate();wake();});
 window.addEventListener('focus',()=>{invalidate();tick();void sync(true);});
 window.addEventListener('online',()=>void sync(true));
 window.addEventListener('qjl-seasonal-preferences-change',()=>{invalidate();wake();});
 window.addEventListener('storage',event=>{if(event.key===null||event.key?.startsWith('qjl:seasonal:')){invalidate();wake();}});
 new MutationObserver(wake).observe(card,{attributes:true,attributeFilter:['class']});
 // No per-second network calls. A visible dashboard retries/resyncs on this low-frequency timer.
 setInterval(()=>void sync(),60000);wake();
})();
