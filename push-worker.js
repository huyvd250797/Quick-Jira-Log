'use strict';
self.addEventListener('message',event=>{if(event.data?.type==='QJL_PUSH_CAPABILITY')event.ports?.[0]?.postMessage({push:true,version:'1.50.12'});});
function pushMonth(value){return typeof value==='string'&&/^(20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/.test(value)?value:null;}
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{};}catch{}
 const month=pushMonth(data.month);
 const url=new URL('/',self.location.origin);if(month)url.searchParams.set('qjlReminderMonth',month);
 event.waitUntil(self.registration.showNotification(typeof data.title==='string'?data.title.slice(0,150):'Quick Jira Log · Nhắc logwork',{
 body:typeof data.body==='string'?data.body.slice(0,400):'Vui lòng kiểm tra và hoàn tất logwork.',
 icon:'/icons/icon-192.png',badge:'/icons/favicon-64.png',tag:data.kind==='test'?'qjl-logwork-test':'qjl-logwork-'+(typeof data.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date)?data.date:month||'reminder')+(data.slot==='2100'?'-2100':''),
 renotify:false,data:{month,url:url.href}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();const month=pushMonth(event.notification.data?.month);
 const url=new URL('/',self.location.origin);if(month)url.searchParams.set('qjlReminderMonth',month);
 event.waitUntil((async()=>{
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const tab=tabs.find(client=>new URL(client.url).origin===self.location.origin);
 if(tab){tab.postMessage({type:'QJL_OPEN_LOGWORK_REMINDER',month});await tab.focus();return;}
 await self.clients.openWindow(url.href);
 })());
});
