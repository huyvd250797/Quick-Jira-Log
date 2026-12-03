'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../lib/dashboard-progress'),H=require('../lib/work-holidays'),UI=require('../lib/ui-tools');
const known=(date,minutes=480,id=date)=>({date,key:'QA-1',id,minutes,overtimeKnown:true,overtime:false});
const range=D.ranges('2026-11-27');
assert.equal(D.period([],range.week).target,1920);assert.equal(D.period([],range.month).target,9600);
assert.equal(D.period([],D.ranges('2026-12-03').week).target,2400);
const days=r=>{const a=[];for(let d=r.start;d<=r.end;d=UI.shiftDate(d,1))a.push(d);return a;};
const whole=days(range.month).filter(d=>H.isWorkingDay(d)).map(d=>known(d));
assert.equal(D.period(whole,range.month).status,'complete');assert.equal(D.period(whole,range.month).minutes,9600);assert.equal(D.period(whole,range.week).minutes,1920);assert.equal(D.period(whole,range.day).minutes,480);
const partialWeek=whole.filter(x=>x.date!=='2026-11-26');assert.equal(D.period(partialWeek,range.week).remaining,480);assert.equal(D.period(partialWeek,range.month).remaining,480);
const withRest=[...whole,known('2026-11-24',480,'holiday'),known('2026-11-28',480,'sat'),{...known('2026-11-27',480,'ot'),overtime:true}];assert.equal(D.period(withRest,range.week).minutes,1920,'Holiday/weekend and OT cannot inflate regular working-day progress');
assert.equal(D.period([...whole,...whole],range.month).minutes,9600,'Dedup API rows');
assert.equal(D.period([...whole,{...known('2026-11-27',60,'unknown'),overtimeKnown:false}],range.week).status,'partial');assert.equal(D.period(whole,range.week,{complete:false}).status,'partial');
assert.equal(D.period([],D.ranges('2026-11-24').day).status,'rest');assert.equal(D.period([known('2026-11-24')],D.ranges('2026-11-24').day).minutes,480,'Manual rest-day work is still visible today without a target/check');assert.equal(D.period([known('2026-12-31')],D.ranges('2027-01-01').month).minutes,0,'Month excludes other-year week rows');
H.withOverrides([{date:'2026-11-27',kind:'off',note:'Nghỉ thêm'},{date:'2026-11-28',kind:'working',note:'Làm bù'}],()=>{assert.equal(D.period([],range.week).target,1920);assert.equal(D.period([],range.week).workingDays,4);assert.equal(D.period([],range.week).holidayDays,2);assert.equal(D.period([known('2026-11-28')],range.week).minutes,480);});
H.withOverrides(days(range.week).map(date=>({date,kind:'off',note:'Nghỉ'})),()=>assert.equal(D.period([],range.week).status,'rest'));
// Every month has full exactly-once read coverage; individual API ranges stay <=31 days.
for(const y of [2026,2027,2028])for(let m=1;m<=12;m++)for(const day of [1,15,new Date(Date.UTC(y,m,0)).getUTCDate()]){
 const date=`${y}-${String(m).padStart(2,'0')}-${String(day).padStart(2,'0')}`,r=D.ranges(date),parts=[r.week,...D.monthParts(date)],all=parts.flatMap(days);assert.equal(new Set(all).size,all.length);for(const d of days(r.month))assert(all.includes(d));for(const p of parts)assert(days(p).length<=31);
}
// Execute the app's production orchestration/rendering, including stale async reads.
const app=fs.readFileSync(__dirname+'/../app.js','utf8'),nodes=new Map();let revision=0,pendingMonth,callCount=0,failMonth=false;
function node(id){if(!nodes.has(id)){const classes=new Set(),attrs={};nodes.set(id,{id,textContent:'',hidden:false,style:{},dataset:{},disabled:false,parentElement:{setAttribute(k,v){attrs[k]=v;}},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle(x,on){if(on)classes.add(x);else classes.delete(x);}},setAttribute(k,v){attrs[k]=v;},getAttribute:k=>attrs[k]});}return nodes.get(id);}
const user={username:'HuyVD'},state={user,historyRevision:0,dashboardSeq:0,dashboardDate:'',dashboardUpdated:0};
const ctx={state,$:node,QuickJiraDashboardProgress:D,QuickJiraCalendar:{displayDuration:n=>n/60+'h'},summaryDateLabel:d=>d.split('-').reverse().join('/'),vietnamToday:()=> '2026-11-27',window:{QuickJiraCompanyCalendar:{ensureReady:async()=>{},getRevision:()=>revision},QuickJiraResume:{schedule(){}}},Intl,Date,historyIsPartial:d=>!!d.partial,
 fetchHistoryRange:async r=>{callCount++;if(r.start===range.week.start&&r.end===range.week.end)return {items:whole.filter(x=>x.date>=r.start&&x.date<=r.end)};await pendingMonth;if(failMonth)throw Error('Month unavailable');return {items:whole.filter(x=>x.date>=r.start&&x.date<=r.end)};}};
vm.createContext(ctx);vm.runInContext(app.slice(app.indexOf('function dashboardPeriodLabel('),app.indexOf('function calendarAppearance(')),ctx);
(async()=>{
 let resolve;pendingMonth=new Promise(r=>resolve=r);const refresh=ctx.refreshDashboard();for(let i=0;i<8;i++)await Promise.resolve();assert.equal(node('dashboardToday').textContent,'8h');assert.equal(node('dashboardWeek').textContent,'32h');assert.equal(node('dashboardMonth').textContent,'—');assert.equal(node('dashboardTodayCheck').hidden,false,'Week can paint before slow month');resolve();await refresh;assert.equal(node('dashboardMonth').textContent,'160h');assert(!node('dashboardMonthCheck').hidden);assert(node('dashboardMonthRemaining').hidden);assert(!node('dashboardState').textContent.includes('lịch công ty'));assert.equal(callCount,3);
 pendingMonth=Promise.resolve();failMonth=true;await ctx.refreshDashboard({force:true});assert.equal(node('dashboardToday').textContent,'8h');assert.equal(node('dashboardMonth').textContent,'—');assert(node('dashboardMonthCheck').hidden);assert.match(node('dashboardState').textContent,/tháng chưa tải được/);
 failMonth=false;pendingMonth=new Promise(r=>resolve=r);const stale=ctx.refreshDashboard();for(let i=0;i<8;i++)await Promise.resolve();state.user={username:'Other'};state.dashboardSeq++;node('dashboardMonth').textContent='new account';resolve();await stale;assert.equal(node('dashboardMonth').textContent,'new account','Old account response never paints');
 state.user=user;pendingMonth=new Promise(r=>resolve=r);const changed=ctx.refreshDashboard();for(let i=0;i<8;i++)await Promise.resolve();revision++;node('dashboardMonth').textContent='new calendar';resolve();await changed;assert.equal(node('dashboardMonth').textContent,'new calendar','Old calendar response never paints');
 state.user=user;pendingMonth=Promise.resolve();const fetcher=ctx.fetchHistoryRange;ctx.fetchHistoryRange=async r=>{const out=await fetcher(r);return {...out,items:[...out.items,{...known('2026-11-27',60,'unknown'),overtimeKnown:false}]};};await ctx.refreshDashboard();assert(node('dashboardTodayCheck').hidden);assert(node('dashboardWeekCheck').hidden);assert(node('dashboardMonthCheck').hidden);assert.match(node('dashboardState').textContent,/chưa đầy đủ/);ctx.fetchHistoryRange=fetcher;
 ctx.window.QuickJiraCompanyCalendar.ensureReady=async()=>{throw Error('Calendar unavailable');};await ctx.refreshDashboard();for(const kind of ['Today','Week','Month']){assert.equal(node('dashboard'+kind+'Target').textContent,'/ —');assert(node('dashboard'+kind+'Check').hidden);}
 console.log('PASS dashboard progress: holiday/company calendars, day/week/month totals, OT/unknown/partial guards, completion/rest, duplicates, 108 cross-month/leap/year scopes, month read budget, week-first paint, per-period error and account/calendar stale response isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
