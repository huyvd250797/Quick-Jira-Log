'use strict';
window.QuickJiraPush=(()=>{
 const $=id=>document.getElementById(id),ownerKey='qjl:push-owner:v1';let user=null,cfg=null,epoch=0,busy=false,deviceActive=false;
 const status=$('pushStatus'),hint=$('pushHint'),enabled=$('enablePushBtn'),disabled=$('disablePushBtn'),test=$('testPushBtn');
 if(!status)return {setAccount(){},async beforeLogout(){}};
 function text(message){hint.textContent=message;}
 function owner(){return String(user?.username||'').trim().toLowerCase();}
 function localOwner(value){try{if(value===undefined)return localStorage.getItem(ownerKey)||'';if(value)localStorage.setItem(ownerKey,value);else localStorage.removeItem(ownerKey);}catch{}return '';}
 function capable(){return window.isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;}
 function controls(active=deviceActive){enabled.disabled=busy||!user||!cfg?.configured||!cfg?.enabled||!capable()||Notification.permission==='denied';disabled.disabled=busy||!capable()||!localOwner();test.disabled=busy||!active||!cfg?.enabled;}
 async function api(action,payload){const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);try{const response=await fetch('/api?action='+action,{method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:abort.signal,...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});const result=await response.json();if(!response.ok||!result.ok)throw Error(result.error||'Chưa kết nối được dịch vụ thông báo.');return result;}finally{clearTimeout(timer);}}
 async function registration(){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Dịch vụ nền chưa sẵn sàng. Hãy cập nhật ứng dụng và thử lại.')),5000);navigator.serviceWorker.ready.then(reg=>{clearTimeout(timer);resolve(reg);},error=>{clearTimeout(timer);reject(error);});});}
 async function current(){return (await registration()).pushManager.getSubscription();}
 function iosHomeRequired(){return /iPhone|iPad|iPod/.test(navigator.userAgent)&&!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone;}
 async function ensureWorker(reg){
  const ready=await new Promise(resolve=>{const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();resolve(false);},1800);channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data?.push===true);};reg.active?.postMessage({type:'QJL_PUSH_CAPABILITY'},[channel.port2]);});
  if(!ready)throw Error('Service worker mới chưa hoạt động. Hãy cập nhật ứng dụng rồi thử bật thông báo lại.');
 }
 async function refresh(){
  const seq=epoch;
  if(!user){status.textContent='Chưa đăng nhập';controls();return;}
  if(!capable()||iosHomeRequired()){status.textContent='Chưa hỗ trợ';text(iosHomeRequired()?'iPhone/iPad: thêm app vào Màn hình chính, mở từ biểu tượng app rồi bật nhận thông báo.':'Trình duyệt chưa hỗ trợ Web Push hoặc app chưa chạy qua HTTPS.');cfg=null;controls();return;}
  try{
   const result=await api('push-config');if(seq!==epoch)return;cfg=result;
   if(!cfg.configured){status.textContent='Chưa cấu hình';text(cfg.reason);controls();return;}
   const sub=await current();if(seq!==epoch)return;
   if(Notification.permission==='denied'){status.textContent='Bị chặn';text('Thông báo đang bị chặn. Cho phép trong cài đặt trình duyệt/hệ điều hành rồi mở lại app.');controls();return;}
   let active=false,device=null;
   if(sub&&localOwner()===owner())device=await api('push-device-status',{endpoint:sub.endpoint});if(seq!==epoch)return;
   active=!!device?.active;deviceActive=active;
   status.textContent=active?'Đã bật':'Chưa bật';
   const summary=device?.lastStatus==='accepted'?' Lần gần nhất đã chuyển tới dịch vụ push (không đồng nghĩa đã đọc).':device?.lastStatus==='failed'?' Lần gửi gần nhất gặp lỗi; hãy gửi thử hoặc đăng ký lại.':device?.lastStatus==='expired'?' Đăng ký đã hết hiệu lực; hãy bật lại.':'';
   text((cfg.enabled?'Nhắc chung lúc 17:30 ngày cuối tháng, giờ Việt Nam; gửi dù đã log đủ hay chưa.':'Lịch nhắc đang được quản trị tắt.')+summary);controls(active);
  }catch(e){if(seq!==epoch)return;status.textContent='Chưa kết nối';text(e.message);controls();}
 }
 async function action(fn){if(busy)return;const seq=epoch;busy=true;controls();try{await fn();}catch(e){if(seq===epoch){status.textContent='Chưa hoàn tất';text(e.message);}}finally{busy=false;controls();}}
 enabled.addEventListener('click',()=>{
  if(busy||!user||!cfg?.configured||!cfg.enabled||!capable())return;
  // Request permission directly from the click, before any await (required on iOS).
  const permission=Notification.requestPermission(),seq=epoch,actionOwner=owner();
  void action(async()=>{
   if(await permission!=='granted')throw Error('Thiết bị chưa cho phép nhận thông báo.');
   if(seq!==epoch) return;
   const reg=await registration();await ensureWorker(reg);if(seq!==epoch)return;
   let sub=await reg.pushManager.getSubscription();
   const key=Uint8Array.from(atob(cfg.publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   if(sub){const saved=sub.options?.applicationServerKey;if(saved&&new Uint8Array(saved).some((v,i)=>v!==key[i])||localOwner()&&localOwner()!==owner()){await sub.unsubscribe();sub=null;}}
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   if(seq!==epoch){await sub.unsubscribe();return;}
   await api('push-subscribe',{subscription:sub.toJSON()});if(seq!==epoch){await sub.unsubscribe();return;}localOwner(actionOwner);await refresh();
  });
 });
 async function disable(){const sub=await current();let error=null;if(sub){try{await api('push-unsubscribe',{endpoint:sub.endpoint});}catch(e){error=e;}const removed=await sub.unsubscribe();if(!removed&&error)throw error;}localOwner('');deviceActive=false;if(error)text('Đã tắt trên trình duyệt; chưa đồng bộ được server. App sẽ dọn đăng ký hết hiệu lực khi gửi lại.');}
 disabled.addEventListener('click',()=>void action(async()=>{await disable();await refresh();}));
 test.addEventListener('click',()=>void action(async()=>{const sub=await current();if(!sub)throw Error('Hãy bật nhận thông báo trước.');const result=await api('push-test',{endpoint:sub.endpoint});status.textContent='Đã bật';text(result.message);}));
 async function setAccount(next){const previous=owner();user=next;epoch++;const seq=epoch;cfg=null;deviceActive=false;controls();
  if(capable()&&next&&localOwner()&&localOwner()!==owner())try{const sub=await current();if(seq!==epoch)return;await sub?.unsubscribe();if(seq!==epoch)return;localOwner('');}catch{}
  if(seq!==epoch)return;
  if(previous!==owner()||next)void refresh();
 }
 async function beforeLogout(){if(!capable())return;try{await disable();}catch{try{const sub=await current();await sub?.unsubscribe();}catch{}localOwner('');}}
 $('settingsBtn')?.addEventListener('click',()=>void refresh());
 navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(user)void refresh();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user&&$('settingsOverlay')?.getAttribute('aria-hidden')==='false')void refresh();});
 return {setAccount,beforeLogout,refresh};
})();
