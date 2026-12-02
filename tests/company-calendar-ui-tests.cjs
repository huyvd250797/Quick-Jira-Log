'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),H=require('../lib/work-holidays');
(async()=>{
 const nodes=new Map(),events=[],intervals=[];let current={ok:true,schemaVersion:1,revision:0,canEdit:true,overrides:[]},gate=null,fail=false,posted=null;
 function node(id){if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,listeners:{},addEventListener(t,f){this.listeners[t]=f;},querySelectorAll(){return [];}});return nodes.get(id);}
 const ctx={window:null,document:{visibilityState:'visible',getElementById:node,addEventListener(){},dispatchEvent(e){events.push(e.type);}},CustomEvent:class{constructor(type){this.type=type;}},Date,Intl,setInterval:f=>intervals.push(f),fetch:async(_url,opts)=>{if(gate)await gate;if(fail)throw Error('Network failed');if(opts.method==='POST'){posted=JSON.parse(opts.body);current={...current,revision:current.revision+1,overrides:[{date:posted.start,kind:posted.kind,note:posted.note}]};}return {ok:true,json:async()=>current};},QuickJiraWorkHolidays:H};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../company-calendar.js','utf8'),ctx);
 const controller=ctx.QuickJiraCompanyCalendar;controller.setAccount({username:'HuyVD'});await controller.ensureReady();assert(!node('companyCalendarForm').hidden);assert.equal(node('companyCalendarYear').value,'2026');
 node('companyCalendarStart').value=node('companyCalendarEnd').value='2026-11-30';node('companyCalendarKind').value='off';node('companyCalendarNote').value='Nghỉ thêm';await node('companyCalendarForm').listeners.submit({preventDefault(){}});assert.equal(posted.revision,0);assert(!H.isWorkingDay('2026-11-30'));assert(events.includes('qjl:calendar-saved'));
 current={...current,canEdit:false};await controller.refresh();assert(node('companyCalendarForm').hidden);assert.match(node('companyCalendarList').innerHTML,/Nghỉ thêm/);
 fail=true;await assert.rejects(controller.refresh,/Network failed/);await assert.rejects(controller.ensureReady,/Network failed/);fail=false;
 let resolve;gate=new Promise(r=>resolve=r);const stale=controller.refresh();controller.setAccount(null);resolve();await stale;assert.equal(H.isWorkingDay('2026-11-30'),true,'Logout clears old shared state and ignores late response');assert(node('companyCalendarForm').hidden);
 console.log('PASS shared calendar UI: login/read-only/admin, range save/revision, state application, network fail-closed, logout and stale response isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
