'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../lib/seasonal-calendar'),H=require('../lib/work-holidays');
(async()=>{
 const base=Date.parse('2026-11-30T04:30:00Z');let elapsed=0,fetches=0,serial=0,preferences=S.normalize(),observer;
 const timers=new Map(),events={},documentEvents={};
 const nodes={dashboardCard:{classList:{hidden:false,contains(){return this.hidden;}}},dashboardEventCountdown:{hidden:true,title:''},dashboardEventName:{textContent:''},dashboardEventTime:{textContent:''}};
 const context={QuickJiraSeasonal:S,QuickJiraWorkHolidays:H,QuickJiraSeasonalThemes:{get preferences(){return preferences;}},Date:class extends Date{static now(){return base+elapsed+7200000;}},performance:{now:()=>elapsed},navigator:{onLine:true},AbortController,
 document:{hidden:false,getElementById:id=>nodes[id],addEventListener:(name,fn)=>documentEvents[name]=fn},
 addEventListener:(name,fn)=>events[name]=fn,
 setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial;},clearTimeout:id=>timers.delete(id),setInterval:()=>{},
 MutationObserver:class{constructor(fn){observer=fn;}observe(){}},
 fetch:async()=>{fetches++;return {ok:true,json:async()=>({ok:true,nowMs:base+elapsed})};}};
 context.window=context;vm.createContext(context);
 vm.runInContext(fs.readFileSync(__dirname+'/../lib/event-countdown.js','utf8'),context);
 vm.runInContext(fs.readFileSync(__dirname+'/../dashboard-countdown.js','utf8'),context);
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};await flush();
 assert.equal(nodes.dashboardEventName.textContent,'Lễ Giáng sinh - 25/12: ');
 assert.equal(nodes.dashboardEventTime.textContent,'Còn 24 ngày 12 giờ 30 phút 0 giây nữa','Server time corrects device clock two hours ahead');
 assert.match(nodes.dashboardEventCountdown.title,/Đã đồng bộ/);assert.equal(fetches,1);
 elapsed+=300000;const pending=[...timers.values()].at(-1);pending.fn();
 assert.equal(nodes.dashboardEventTime.textContent,'Còn 24 ngày 12 giờ 25 phút 0 giây nữa','One delayed callback catches up five minutes, not one second');assert.equal(fetches,1);
 context.document.hidden=true;documentEvents.visibilitychange();assert.equal(timers.size,0,'Hidden tab stops per-second timers');
 elapsed+=7200000;context.document.hidden=false;documentEvents.visibilitychange();await flush();
 assert.equal(nodes.dashboardEventTime.textContent,'Còn 24 ngày 10 giờ 25 phút 0 giây nữa');assert.equal(fetches,2);
 preferences=S.normalize({rules:{birthday:{schedule:{repeat:true,start:'12-01',end:'12-01'}}}});events['qjl-seasonal-preferences-change']();
 assert.equal(nodes.dashboardEventName.textContent,'Sinh nhật - 01/12: ');
 preferences=S.normalize();events['qjl-seasonal-preferences-change']();assert.equal(nodes.dashboardEventName.textContent,'Lễ Giáng sinh - 25/12: ');
 nodes.dashboardCard.classList.hidden=true;observer();assert.equal(timers.size,0);
 nodes.dashboardCard.classList.hidden=false;observer();assert(timers.size>0);
 console.log('PASS: realtime controller syncs server time, catches throttled timers, pauses hidden tabs, resyncs on resume, refreshes account/event preferences and dashboard visibility.');
})().catch(e=>{console.error(e);process.exitCode=1;});
