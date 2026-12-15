'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const jira=require('../lib/jira'),session=require('../lib/session'),wlp=require('../lib/worklogpro'),users=require('../lib/calendar-users');
const old=[{...jira},{...session},{...wlp},{...users}];
(async()=>{
 const me={name:'boss',key:'BOSS'},auth={username:'boss',mode:'basic',password:'fixture',me};let overtimeCalls=0,release;
 const gate=new Promise(r=>release=r),logs=Array.from({length:94},(_,i)=>({id:String(i+1),author:me,started:`2026-11-${String(i%28+1).padStart(2,'0')}T08:00:00.000+0700`,timeSpentSeconds:3600,comment:'Fixture'}));
 Object.assign(jira,{searchIssuesWorkedOnDate:async()=>['QA-1'],searchRecentlyWorkedIssues:async()=>[],searchIssuesWithWorklogDate:async()=>['QA-1'],getIssueWorklogs:async()=>[...logs,{...logs[0],id:'foreign',author:{name:'other',key:'OTHER'}}],getIssuesByKeys:async()=>[{key:'QA-1',fields:{summary:'Synthetic month',project:{key:'QA'},status:{name:'Done'},issuetype:{name:'Sub-task',subtask:true}}}]});
 session.getSession=()=>auth;
 wlp.enrichHistory=async items=>{overtimeCalls++;await gate;for(const item of items){item.overtime=true;item.overtimeKnown=true;item.overtimeSource='worklogpro';}return {unavailable:0};};
 users.resolveCalendarUser=async()=>me;users.discoverCalendarUserIssues=async()=>['QA-1'];
 const own=require('../handlers/worklog-history'),viewer=require('../handlers/calendar-history');
 const request=async(handler,scope)=>{const res={setHeader(){},end(value){this.data=JSON.parse(value);}};await handler({method:'GET',query:{date:'2026-11-01',endDate:'2026-11-30',scope,force:'1'}},res);assert.equal(res.statusCode,200);return res.data;};
 const full=request(own,undefined);
 for(let i=0;i<8;i++)await new Promise(setImmediate);assert.equal(overtimeCalls,1);
 const started=performance.now();
 const timeout=new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('Overview was blocked by per-item OT')),2000);t.unref();});
 for(const handler of [own,viewer]){
  const overview=await Promise.race([request(handler,'calendar-month'),timeout]);assert.equal(overview.items.length,94);assert.equal(overview.items.reduce((n,x)=>n+x.minutes,0),5640);assert(overview.items.every(x=>x.overtimeKnown===false));assert(overview.sourceDetails.overtimeDeferred);assert(!overview.sourceDetails.overtimeUnavailable);assert.equal(overtimeCalls,1,'Neither month reader waits for or requests plugin OT');
 }
 const preflight=await Promise.race([request(own,'calendar-preflight'),timeout]);assert(preflight.sourceDetails.calendarPreflight);assert(preflight.items.every(x=>!x.overtimeKnown));assert.equal(overtimeCalls,1,'Save preflight must never wait for OT');
 console.log('Synthetic 94-worklog month readers completed in '+Math.round(performance.now()-started)+'ms while full OT was deliberately held; excludes real Jira/network time.');
 release();assert((await full).items.every(x=>x.overtimeKnown&&x.overtime));
 const app=fs.readFileSync(__dirname+'/../app.js','utf8');
 // Overview responses must never enter full history/dashboard caches.
 const fetched=[],cacheContext={state:{user:{username:'boss'},historyRevision:1,historyCache:new Map()},api:async path=>{fetched.push(path);return {items:[],overview:path.includes('scope=calendar-month'),preflight:path.includes('scope=calendar-preflight')};}};
 vm.createContext(cacheContext);vm.runInContext(app.slice(app.indexOf('async function fetchHistoryRange('),app.indexOf('function historyIsPartial(')),cacheContext);
 const range={start:'2026-11-01',end:'2026-11-30'};
 assert((await cacheContext.fetchHistoryRange(range,'',false,false,true)).overview);
 assert(!(await cacheContext.fetchHistoryRange(range)).overview);
 assert(!(await cacheContext.fetchHistoryRange(range)).overview);assert.equal(fetched.length,2,'Separate caches and ordinary cache hit');assert((await cacheContext.fetchHistoryRange(range,'',false,false,false,true)).preflight);assert(!(await cacheContext.fetchHistoryRange(range)).preflight);assert.equal(fetched.length,3,'Preflight never contaminates full history cache');
 await cacheContext.fetchHistoryRange(range,'',true,false,true);assert.equal(fetched.length,4,'Manual refresh bypasses overview cache');
 // Exercise the real day enrichment controller with slow A followed by fast B.
 const nodes={historyDate:{value:'2026-11-01'},historyOverlay:{getAttribute:()=> 'false'},calendarAgenda:{setAttribute(){}}};let resolveA,renders=0;
 const state={user:{username:'boss'},historyRevision:1,historySeq:1,historyView:'calendar',calendarMode:'month',historyLoaded:true,historyLoading:false,historyItems:[{id:'1',key:'QA-1',date:'2026-11-01',minutes:60,overtimeKnown:false},{id:'2',key:'QA-1',date:'2026-11-02',minutes:120,overtimeKnown:false}]};
 const context={state,calendarViewedUser:null,$:id=>nodes[id],calendarReadOnly:()=>false,renderCalendarAgenda:()=>renders++,fetchHistoryRange:async range=>{if(range.start==='2026-11-01')await new Promise(r=>resolveA=r);return {items:[{id:range.start.endsWith('01')?'1':'2',key:'QA-1',overtime:true,overtimeKnown:true,overtimeSource:'worklogpro',minutes:999}]};}};
 vm.createContext(context);vm.runInContext(app.slice(app.indexOf('let monthDetailSeq=0;'),app.indexOf('function renderMonthlyCalendar(date)')),context);
 const a=context.loadMonthDayOvertime();nodes.historyDate.value='2026-11-02';await context.loadMonthDayOvertime();resolveA();await a;
 assert.equal(state.historyItems[0].overtimeKnown,false,'Old selection response cannot update the new selection');assert.equal(state.historyItems[1].overtime,true);assert.equal(state.historyItems[1].minutes,120,'OT enrichment never changes authoritative core totals');assert.equal(renders,1);
 const detail=context.loadMonthDayOvertime();await detail;assert.equal(renders,1,'Known day does not query again');
 // Real settings handoff must reset saved scroll and never align a section under sticky header.
 let frame,opened=0,focused=0;const sheet={scrollTop:400,scrollLeft:20},settings={querySelector:()=>sheet};
 const settingsContext={$:id=>id==='settingsOverlay'?settings:{focus(opts){assert(opts.preventScroll);focused++;}},openSettings(){opened++;},requestAnimationFrame:fn=>frame=fn,document:{addEventListener(_e,fn){this.handler=fn;}}};
 vm.createContext(settingsContext);vm.runInContext(app.slice(app.indexOf('function resetSettingsScroll()'),app.indexOf('function closeSettings()')),settingsContext);
 const start=app.indexOf("document.addEventListener('qjl:open-push-settings'"),end=app.indexOf('\n});',start)+4;vm.runInContext(app.slice(start,end),settingsContext);settingsContext.document.handler();frame();assert.equal(sheet.scrollTop,0);assert.equal(sheet.scrollLeft,0);assert.equal(opened,1);assert.equal(focused,1);
 console.log('PASS month overview: full author/date filtering, no plugin waterfall, full-reader OT retained, stale day responses ignored, totals preserved; settings handoff resets top without scrollIntoView.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Object.assign(jira,old[0]);Object.assign(session,old[1]);Object.assign(wlp,old[2]);Object.assign(users,old[3]);});
