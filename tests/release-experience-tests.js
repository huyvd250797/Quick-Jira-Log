'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../lib/event-countdown'),S=require('../lib/seasonal-calendar'),clockHandler=require('../handlers/clock');
const stamp=s=>Date.parse(s),prefs=S.normalize();
const list=C.eventsForYear(2026);
assert.equal(C.formatEvent(list.find(e=>e.id==='april')),'Ngày Giải phóng Miền Nam, thống nhất đất nước - 30/04');
assert.equal(C.formatEvent(list.find(e=>e.id==='teachers')),'Ngày Nhà giáo Việt Nam - 20/11');
assert.equal(C.formatEvent(list.find(e=>e.id==='tet')),'Tết Nguyên đán - 01/01 âm lịch');
for(const event of list)assert.match(C.formatEvent(event),/ - \d{2}\/\d{2}( âm lịch)?$/);
assert.deepEqual(C.nearest(stamp('2026-11-30T04:30:00Z')).displayNames,['Lễ Giáng sinh - 25/12']);
assert.equal(C.nearest(stamp('2026-11-30T04:30:00Z')).date,'2026-12-25');
assert.equal(C.nearest(stamp('2026-12-20T00:00:00+07:00')).date,'2026-12-25','Christmas uses 25/12, not theme activation 20/12');
assert.deepEqual(C.splitRemaining(stamp('2026-12-25T00:00:00+07:00'),stamp('2026-11-30T11:30:00+07:00')),{days:24,hours:12,minutes:30,seconds:0});
assert.equal(C.nearest(stamp('2026-12-24T16:59:59.500Z')).isToday,false);
assert.equal(C.splitRemaining(stamp('2026-12-24T17:00:00Z'),stamp('2026-12-24T16:59:59.500Z')).seconds,1);
assert.equal(C.nearest(stamp('2026-12-24T17:00:00Z')).isToday,true);
assert.equal(C.nearest(stamp('2026-12-25T17:00:00Z')).date,'2027-01-01');
assert.equal(C.nearest(stamp('2026-12-31T16:59:59Z')).date,'2027-01-01');
assert.equal(C.nearest(stamp('2026-12-31T17:00:00Z')).isToday,true);
assert.equal(S.eventDate('halloween',2026),'2026-10-31');assert.equal(S.eventDate('tet',2027),'2027-02-06');assert.equal(S.eventDate('teachers',2026),'2026-11-20');
for(const id of ['tet','moon','lantern','hungking','doanngo','vulan']){
 const date=S.eventDate(id,2027),parts=new Intl.DateTimeFormat('en-u-ca-chinese',{timeZone:'Asia/Ho_Chi_Minh',month:'numeric',day:'numeric'}).formatToParts(new Date(date+'T12:00:00+07:00'));
 const month=parts.find(p=>p.type==='month').value,day=parts.find(p=>p.type==='day').value;
 const expected={tet:['1','1'],moon:['8','15'],lantern:['1','15'],hungking:['3','10'],doanngo:['5','5'],vulan:['7','15']}[id];
 // ICU Chinese month 1/2027 follows UTC+8; Vietnam's UTC+7 new moon is one day earlier.
 if(id==='tet')assert.equal(date,'2027-02-06');
 else if(id==='lantern')assert.equal(date,'2027-02-20');
 else assert.deepEqual([month,day],expected);
}
prefs.rules.birthday.schedule={repeat:true,start:'12-10',end:'12-10'};
assert.equal(C.nearest(stamp('2026-11-30T00:00:00+07:00'),prefs).id,'birthday');
prefs.rules.birthday.enabled=false;assert.equal(C.nearest(stamp('2026-11-30T00:00:00+07:00'),prefs).id,'christmas');
prefs.rules.birthday.enabled=true;prefs.rules.birthday.schedule={repeat:false,start:'2025-12-10',end:'2025-12-10'};
assert.equal(C.nearest(stamp('2026-11-30T00:00:00+07:00'),prefs).id,'christmas');
prefs.rules.birthday.schedule={repeat:true,start:'02-29',end:'02-29'};
assert(!C.eventsForYear(2027,prefs).some(e=>e.id==='birthday'));assert(C.eventsForYear(2028,prefs).some(e=>e.id==='birthday'));
assert(C.eventsForYear(2027).some(e=>e.date==='2027-05-01'));assert(C.eventsForYear(2027).some(e=>e.date==='2027-07-27'));
assert.deepEqual(C.splitRemaining(0,10),{days:0,hours:0,minutes:0,seconds:0});
let wall=stamp('2026-11-30T12:00:00Z'),mono=100;const clock=C.createClock({wallNow:()=>wall,monoNow:()=>mono});assert.equal(clock.now(),wall);
const server=stamp('2026-11-30T04:00:00Z');assert(clock.accept(server,0,100));assert.equal(clock.now(),server+50);
mono+=300000;wall+=9000000;assert.equal(clock.now(),server+300050,'Monotonic server anchor resists timer throttling and wrong device wall time');
assert(!clock.accept(NaN,0));assert(!clock.accept(100,0));assert(!clock.accept(server,mono-20000));
(async()=>{
 for(const method of ['GET','POST']){
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(v){this.body=JSON.parse(v);}};
  const before=Date.now();await clockHandler({method},res);
  assert.equal(res.statusCode,method==='GET'?200:405);assert.equal(res.headers['Cache-Control'],'no-store, max-age=0');
  if(method==='GET')assert(res.body.nowMs>=before&&res.body.nowMs<=Date.now());
 }
 // Exercise actual update lifecycle functions with a dialog DOM fixture.
 const nodes=new Map();function el(id){if(!nodes.has(id))nodes.set(id,{textContent:'',disabled:false,open:false,listeners:{},classList:{add(){},remove(){},contains(){return true;}},addEventListener(type,fn){this.listeners[type]=fn;},showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(id);}
 const state={calendarDrafts:new Map(),swUpdateRequested:false,swReloading:false};let confirmation=true,reloads=0;const timers=[];
 const context={state,$:el,window:{},confirm:()=>confirmation,location:{reload(){reloads++;}},setTimeout:fn=>timers.push(fn)};vm.createContext(context);
 const app=fs.readFileSync(__dirname+'/../app.js','utf8');vm.runInContext(app.slice(app.indexOf('let deferredAppUpdateWorker'),app.indexOf("if ('serviceWorker' in navigator")),context);
 const worker={postMessage(v){this.message=v;}},registration={waiting:worker};context.showAppUpdateBanner(registration);assert(el('appUpdateBanner').open);
 state.bulkSubmitInFlight=true;await el('appUpdateBtn').listeners.click();assert(!state.swUpdateRequested);assert.match(el('appUpdateStatus').textContent,/Đợi/);state.bulkSubmitInFlight=false;
 state.calendarDrafts.set('draft',{});confirmation=false;await el('appUpdateBtn').listeners.click();assert(!state.swUpdateRequested);assert(!el('appUpdateBtn').disabled);state.calendarDrafts.clear();
 context.dismissAppUpdate();assert(!el('appUpdateBanner').open);context.showAppUpdateBanner(registration);assert(!el('appUpdateBanner').open,'Deferral does not nag for same worker');
 const worker2={postMessage(v){this.message=v;}};context.showAppUpdateBanner({waiting:worker2});assert(el('appUpdateBanner').open,'New worker can notify');
 await el('appUpdateBtn').listeners.click();assert(state.swUpdateRequested);assert.equal(worker2.message.type,'SKIP_WAITING');assert(el('dismissAppUpdateBtn').disabled);
 context.dismissAppUpdate();assert(el('appUpdateBanner').open,'Do not dismiss during requested activation');
 timers.at(-1)();assert(!state.swUpdateRequested);assert(!el('dismissAppUpdateBtn').disabled);assert(!el('appUpdateBtn').disabled);assert.equal(reloads,0);
 let canceled=false;el('appUpdateBanner').listeners.cancel({preventDefault(){canceled=true;}});assert(canceled);assert(!el('appUpdateBanner').open);
 const html=fs.readFileSync(__dirname+'/../index.html','utf8');assert(html.includes('© 2026 HuyVo. All rights reserved.'));
 assert(html.indexOf('dismissAppUpdateBtn')<html.indexOf('id="appUpdateBtn"'));
 assert.match(html,/<dialog id="appUpdateBanner"[^>]*aria-labelledby/);
 console.log('PASS: canonical solar/lunar event dates, VN midnight/year/leap boundaries, birthdays and holidays, monotonic server clock/API, modal busy/draft/defer/activation/retry/cancel lifecycle.');
})().catch(e=>{console.error(e);process.exitCode=1;});
