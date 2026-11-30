'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const listeners={},shown=[],messages=[],windows=[];let focused=0,tab=null;
 const self={location:{origin:'https://app.example'},addEventListener:(t,fn)=>listeners[t]=fn,registration:{showNotification:async(title,options)=>shown.push({title,options})},clients:{matchAll:async()=>tab?[tab]:[],openWindow:async url=>windows.push(url)}};
 const ctx={self,URL};vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../push-worker.js','utf8'),ctx);
 let capability;listeners.message({data:{type:'QJL_PUSH_CAPABILITY'},ports:[{postMessage:m=>capability=m}]});assert(capability.push);
 let pending;listeners.push({data:{json:()=>({title:'Nhắc logwork tháng 11/2026',body:'Kiểm tra logwork',month:'2026-11',url:'https://evil.example',kind:'monthly'})},waitUntil:p=>pending=p});await pending;
 assert.equal(shown.length,1);assert.equal(shown[0].options.data.url,'https://app.example/?qjlReminderMonth=2026-11');assert.equal(shown[0].options.tag,'qjl-logwork-2026-11');assert.equal(shown[0].options.renotify,false);

 listeners.push({data:{json:()=>({month:'2027-04',date:'2027-04-30',kind:'weekly'})},waitUntil:p=>pending=p});await pending;assert.equal(shown.at(-1).options.tag,'qjl-logwork-2027-04-30');
 listeners.push({data:{json:()=>({month:'2027-04',date:'2027-04-30',kind:'monthly',slot:'2100'})},waitUntil:p=>pending=p});await pending;assert.equal(shown.at(-1).options.tag,'qjl-logwork-2027-04-30-2100');assert.notEqual(shown.at(-1).options.tag,shown.at(-2).options.tag,'Evening reminder must not replace 17:30 notification');
 let closed=false;listeners.notificationclick({notification:{data:shown[0].options.data,close(){closed=true;}},waitUntil:p=>pending=p});await pending;assert(closed);assert.equal(windows[0],'https://app.example/?qjlReminderMonth=2026-11');
 tab={url:'https://app.example/',postMessage:m=>messages.push(m),focus:async()=>focused++};listeners.notificationclick({notification:{data:shown[0].options.data,close(){}},waitUntil:p=>pending=p});await pending;assert.equal(focused,1);assert.equal(messages[0].month,'2026-11');assert.equal(windows.length,1,'Existing tab receives message without forced navigation/reload');
 listeners.push({data:{json:()=>{throw Error('bad');}},waitUntil:p=>pending=p});await pending;assert(shown[1].title.includes('Quick Jira Log'));
 // Exercise the real calendar notification-intent handler without reloading a live draft.
 const app=fs.readFileSync(__dirname+'/../app.js','utf8'),start=app.indexOf('let pendingPushReminderMonth'),end=app.indexOf('function openHistory()',start);
 let opens=0,clears=0,allowed=false,receiver;const nodes={historyDate:{value:''},historyOverlay:{getAttribute:()=> 'true'}};
 const state={user:null,calendarDrafts:new Map()};const context={state,location:{search:'?qjlReminderMonth=2026-11',href:'https://app.example/?qjlReminderMonth=2026-11'},URL,URLSearchParams,history:{replaceState(){}},navigator:{serviceWorker:{addEventListener:(_t,fn)=>receiver=fn}},window:{},$:id=>nodes[id],historyNavigation:null,showToast(){},confirm:()=>allowed,clearCalendarDrafts(){clears++;state.calendarDrafts.clear();},openHistory:()=>opens++,resetCalendarViewer(){},renderWorklogHistory(){},loadWorklogHistory(){}};
 vm.createContext(context);vm.runInContext(app.slice(start,end),context);context.openPushReminder('2026-11');assert.equal(opens,0);state.user={username:'boss'};state.calendarDrafts.set('draft',{});context.openPushReminder('2026-11');assert.equal(opens,0);assert.equal(clears,0);allowed=true;context.openPushReminder('2026-11');assert.equal(clears,1);assert.equal(opens,1);assert.equal(nodes.historyDate.value,'2026-11-01');
 context.openPushReminder('2026-99');assert.equal(opens,1);state.bulkSubmitInFlight=true;context.openPushReminder('2026-12');assert.equal(opens,1);
 assert(app.includes('if(pendingPushReminderMonth)queueMicrotask'));
 console.log('PASS worker/deep link: visible notifications, safe same-origin URLs, month tags, capability handshake, existing-tab focus without reload, login continuation, invalid-month and unsaved/in-flight guards.');
})().catch(e=>{console.error(e);process.exitCode=1;});
