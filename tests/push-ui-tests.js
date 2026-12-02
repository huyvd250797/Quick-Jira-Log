'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const nodes=new Map(),store=new Map(),calls=[];let native=null,active=false,permissionCalls=0,unsubscribed=0,subscribeCalls=0,failUnsubscribe=false,registerGate=null,resolveRegister=null;const toasts=[];let mode='daily',failSchedule=false;
 const keys=require('web-push').generateVAPIDKeys();
 function node(id){if(!nodes.has(id))nodes.set(id,{textContent:'',disabled:false,attrs:{},listeners:{},addEventListener(t,fn){this.listeners[t]=fn;},getAttribute(k){return this.attrs[k]||'false';},setAttribute(k,v){this.attrs[k]=v;}});return nodes.get(id);}
 function makeSub(){const value={endpoint:'https://fcm.googleapis.com/fcm/send/unit',options:{},toJSON(){return {endpoint:this.endpoint,keys:{auth:'test',p256dh:'test'}};},async unsubscribe(){unsubscribed++;native=null;return true;}};return value;}
 const radios=['daily','weekly','monthly'].map(v=>Object.assign(node('radio-'+v),{value:v,checked:v==='daily'}));
 const reg={active:{postMessage(_m,ports){ports[0].postMessage({push:true});}},pushManager:{async getSubscription(){return native;},async subscribe(){subscribeCalls++;native=makeSub();return native;}}};
 const context={showToast:m=>toasts.push(m),window:null,isSecureContext:true,PushManager:class{},Notification:{permission:'granted',requestPermission(){permissionCalls++;return Promise.resolve('granted');}},navigator:{userAgent:'Chrome Desktop',serviceWorker:{ready:Promise.resolve(reg),addEventListener(){}}},document:{hidden:false,getElementById:node,querySelector:()=>true,querySelectorAll:()=>radios,addEventListener(){}},matchMedia:()=>({matches:false}),sessionStorage:{getItem:()=>null,setItem(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},setTimeout,clearTimeout,AbortController,Uint8Array,atob,
 MessageChannel:class{constructor(){this.port1={close(){}};this.port2={postMessage:data=>this.port1.onmessage({data})};}},
 fetch:async(url,options)=>{const action=url.split('=')[1],body=options.body?JSON.parse(options.body):null;calls.push({action,body});let result={ok:true};
 if(action==='push-config')Object.assign(result,{configured:true,enabled:true,publicKey:keys.publicKey});
 if(action==='push-subscribe'){if(registerGate)await registerGate;active=true;mode=body.schedule;}
 if(action==='push-device-status'){result.active=active;result.schedule=mode;}
 if(action==='push-schedule'){if(failSchedule)return {ok:false,json:async()=>({ok:false,error:'Schedule save failed'})};mode=body.schedule;result.schedule=mode;}
 if(action==='push-unsubscribe'){if(failUnsubscribe)return {ok:false,json:async()=>({ok:false,error:'Network unavailable'})};active=false;}
 if(action==='push-test')Object.assign(result,{accepted:1,message:'Đã chuyển thông báo thử tới dịch vụ push.'});
 return {ok:true,json:async()=>result};}};
 context.window=context;vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/../push-notifications.js','utf8'),context);
 const flush=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
 await context.QuickJiraPush.setAccount({username:'boss'});await flush();assert.equal(node('pushStatus').textContent,'Chưa bật');assert(!node('pushToggle').disabled);
 registerGate=new Promise(resolve=>resolveRegister=resolve);
 node('pushToggle').listeners.click();assert.equal(node('pushToggle').attrs['aria-checked'],'true','Thumb moves immediately before backend responds');assert.equal(node('pushToggle').attrs['aria-busy'],'true');assert(node('pushToggle').disabled);assert.equal(node('pushStatus').textContent,'Đang bật…');assert.equal(toasts.length,0);await flush();assert(!active);assert.equal(toasts.length,0);resolveRegister();registerGate=null;
 assert.equal(permissionCalls,1,'Permission request runs synchronously inside click');await flush();assert.equal(subscribeCalls,1);assert(active);assert.equal(node('pushStatus').textContent,'Đã bật');assert.equal(node('pushToggle').attrs['aria-checked'],'true');assert(!node('testPushBtn').disabled);assert.equal(toasts.at(-1),'Đã bật thông báo trên thiết bị này.');assert.equal(node('pushToggle').attrs['aria-busy'],'false');
 assert.equal(mode,'daily');assert(radios[0].checked);
 const choose=async value=>{for(const r of radios)r.checked=r.value===value;radios.find(r=>r.value===value).listeners.change();await flush();};
 await choose('weekly');assert.equal(mode,'weekly');assert(radios[1].checked);assert.match(node('pushScheduleText').textContent,/ngày làm việc cuối cùng của tuần/);
 await choose('monthly');assert.equal(mode,'monthly');assert(radios[2].checked);await context.QuickJiraPush.refresh();assert(radios[2].checked,'Server mode survives UI refresh');
 failSchedule=true;await choose('daily');assert.equal(mode,'monthly');assert(radios[2].checked,'Failed update rolls radio back');assert.equal(toasts.at(-1),'Schedule save failed');failSchedule=false;
 node('testPushBtn').listeners.click();await flush();assert.match(node('pushHint').textContent,/Đã chuyển/);
 await context.QuickJiraPush.setAccount({username:'another'});await flush();assert.equal(unsubscribed,1);assert(!store.has('qjl:push-owner:v1'));assert.equal(node('pushStatus').textContent,'Chưa bật','Switching accounts does not silently enroll new user');
 node('pushToggle').listeners.click();await flush();assert.equal(subscribeCalls,2);assert.equal(store.get('qjl:push-owner:v1'),'another');
 failUnsubscribe=true;node('pushToggle').listeners.click();await flush();assert.equal(native,null,'Local unsubscribe still succeeds when server is unavailable');assert.equal(node('pushStatus').textContent,'Chưa bật');assert.equal(node('pushToggle').attrs['aria-checked'],'false');
 failUnsubscribe=false;node('pushToggle').listeners.click();await flush();await context.QuickJiraPush.beforeLogout();assert.equal(native,null);assert(!store.has('qjl:push-owner:v1'));
 context.Notification.permission='denied';await context.QuickJiraPush.refresh();assert.equal(node('pushStatus').textContent,'Bị chặn');assert(node('pushToggle').disabled);
 await context.QuickJiraPush.setAccount(null);await flush();assert.equal(node('pushStatus').textContent,'Chưa đăng nhập');
 console.log('PASS subscription UI fixture: explicit gesture permission, enable/test/disable, account isolation/no automatic opt-in, local unsubscribe on API failure, logout and denied permission states.');
})().catch(e=>{console.error(e);process.exitCode=1;});
