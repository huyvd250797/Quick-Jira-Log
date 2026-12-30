const assert=require('node:assert/strict'),{chromium}=require('playwright'),{server}=require('./serve.cjs'),fs=require('node:fs');
(async()=>{
 await new Promise(r=>server.listen(4198,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox']});
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),page=await ctx.newPage(),errors=[],reads=[];let fail=false,split=false,hold=false;
  const mk=(id,date,minutes,ot=false)=>({id,key:'EPU01-'+id,project:'EPU01',summary:'Rà soát dữ liệu',description:'Fixture',date,start:ot?'17:30':'08:00',end:ot?'19:30':minutes===480?'16:00':'14:00',minutes,timeSpentSeconds:minutes*60,overtime:ot,overtimeKnown:true});
  const logs=[mk('1','2027-01-18',480),mk('2','2027-01-20',360),mk('3','2027-01-20',120,true),mk('4','2027-01-01',120,true)];
  page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date('2027-01-20T03:00:00Z'));
  await page.route('**/api?*',async route=>{const u=new URL(route.request().url()),action=u.searchParams.get('action');let d={ok:true,issues:[],items:[]};
   if(action==='status')d={ok:true,authenticated:true,user:{username:'boss',displayName:'Boss'}};
   if(action==='company-calendar')d={ok:true,schemaVersion:1,revision:1,canEdit:false,overrides:[{date:'2027-01-19',kind:'holiday',note:'Nghỉ bù công ty'}]};
   if(action==='theme-calendar')d={ok:true,config:null,revision:0,canEdit:false};
   if(action==='worklog-history'){
    const a=u.searchParams.get('date'),b=u.searchParams.get('endDate')||a;
    if(u.searchParams.get('scope')==='calendar-fast'){
     assert.equal(u.searchParams.get('legacy'),'1','Week and month must use direct reader');reads.push(a+'|'+b);
     if(hold)await new Promise(r=>setTimeout(r,400));
     if(split&&a!==b){await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({ok:false,error:'CALENDAR_SPLIT'})});return;}
     if(fail&&a<= '2027-01-20'&&b>='2027-01-20'){await route.fulfill({status:504,contentType:'application/json',body:JSON.stringify({ok:false,error:'Fixture slow Jira'})});return;}
    }
    d={ok:true,items:logs.filter(x=>x.date>=a&&x.date<=b),skipped:[],truncated:false,sourceDetails:{}};
   }
   await route.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  });
  await page.goto('http://127.0.0.1:4198');await page.waitForFunction(()=>!document.body.classList.contains('booting'));
  hold=true;await page.evaluate(()=>openHistory());assert(await page.locator('#worklogCalendar').isHidden());assert(await page.locator('#calendarWeekSummary').isHidden());await page.waitForFunction(()=>state.historyLoaded&&!state.historyLoading);
  hold=false;assert.equal(await page.locator('#historyListViewBtn').isVisible(),false);
  const labels=page.locator('[data-calendar-date="2027-01-19"] .week-holiday-label');assert.equal(await labels.count(),2);assert((await labels.first().textContent()).includes('Nghỉ bù'));
  // A cancelled drag must release interaction locks immediately.
  const block=page.locator('#weeklyCalendar [data-week-event]').first();await block.scrollIntoViewIfNeeded();const pos=await block.boundingBox();
  await block.dispatchEvent('pointerdown',{pointerId:7,pointerType:'mouse',button:0,clientX:pos.x+12,clientY:pos.y+12});
  await page.locator('body').dispatchEvent('pointermove',{pointerId:7,pointerType:'mouse',clientX:pos.x+12,clientY:pos.y+25});
  await page.locator('body').dispatchEvent('pointercancel',{pointerId:7,pointerType:'mouse'});
  assert.equal(await page.evaluate(()=>calendarGesture),null);assert(!await page.locator('body').evaluate(e=>e.classList.contains('calendar-dragging')));
  await page.locator('#calendarMonthBtn').click();await page.waitForFunction(()=>state.historyLoaded&&!state.historyLoading&&state.calendarMode==='month');
  const complete=page.locator('[data-date="2027-01-18"]');assert.equal(await complete.locator('.month-complete').count(),1);assert.equal(await complete.locator('.month-regular').count(),0);
  const incomplete=page.locator('[data-date="2027-01-20"]');assert((await incomplete.locator('.month-regular').textContent()).includes('6h'));assert((await incomplete.locator('.month-ot').textContent()).includes('2h'));assert.equal(await incomplete.locator('.month-complete').count(),0);
  assert((await page.locator('[data-date="2027-01-01"] .month-ot').textContent()).includes('2h'));
  await incomplete.click();assert(await page.locator('#calendarDayPanel').isVisible());
  assert.equal(await page.locator('#calendarAgenda .calendar-event').count(),2);
  if(width<900){assert(await page.locator('#historyOverlay').evaluate(e=>e.classList.contains('month-day-open')));const grid=await page.locator('#calendarGrid').boundingBox();assert(grid.width<=width);}
  await page.locator('#calendarAgenda [data-event-index="0"]').click();await page.waitForFunction(()=>document.getElementById('worklogCorrectionDialog').open);
  await page.locator('#cancelCorrectionBtn').click();await page.waitForFunction(()=>!document.getElementById('worklogCorrectionDialog').open);
  if(width<900){await page.waitForFunction(()=>document.getElementById('historyOverlay').classList.contains('month-day-open'));await page.locator('#calendarDayClose').click();}
  for(const mode of ['light','dark']){await page.evaluate(mode=>document.documentElement.dataset.theme=mode,mode);const box=await page.locator('#calendarGrid').boundingBox();assert(box.width<=width);}
  await page.screenshot({path:'/workspace/scratch/6c08e9c145af/build522/calendar-'+width+'.png'});
  // Failed partition must hide totals; retry reuses successful parts.
  split=true;fail=true;await page.evaluate(()=>loadWorklogHistory({quiet:true,force:true}));await page.waitForFunction(()=>!state.historyLoading);assert(!await page.evaluate(()=>state.historyLoaded));assert(await page.locator('.history-retry-btn').isVisible());
  const before=reads.length;fail=false;await page.locator('.history-retry-btn').click();await page.waitForFunction(()=>state.historyLoaded&&!state.historyLoading);const retried=reads.slice(before);assert(retried.filter(x=>x.split('|')[0]===x.split('|')[1]).every(x=>x.startsWith('2027-01-20')));
  // Stop and close respond during an outstanding read; no late response repaints.
  hold=true;await page.evaluate(()=>{void loadWorklogHistory({quiet:true,force:true})});assert(await page.locator('#worklogCalendar').isHidden());assert(await page.locator('#calendarWeekSummary').isHidden());await page.locator('#calendarLoadStop').click();await page.waitForFunction(()=>!state.historyLoading);assert((await page.locator('#worklogHistoryState').textContent()).includes('ngưng'));
  await page.locator('#closeHistoryBtn').click();await page.waitForFunction(()=>document.getElementById('historyOverlay').getAttribute('aria-hidden')==='true');
  await page.waitForTimeout(450);assert.equal(await page.locator('#historyOverlay').getAttribute('aria-hidden'),'true');
  assert.deepEqual(errors,[]);console.log(width+'px complete totals/OT/check circles, holiday sessions, daily sheet/edit return, retry retention, stop/close and late-response guards passed');await ctx.close();
 }
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
