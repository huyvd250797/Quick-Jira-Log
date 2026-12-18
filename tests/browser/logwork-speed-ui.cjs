'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{server}=require('./serve.cjs');
(async()=>{
 await new Promise(r=>server.listen(4259,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-background-networking','--disable-component-update','--disable-sync']});
 try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:683}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'}),page=await context.newPage(),errors=[],blocked=[];
  // Deny every non-local destination before running any application code.
  // All API responses below are fixed fixtures; no real Jira is contacted.
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!=='http://127.0.0.1:4259'){blocked.push(u.origin);return route.abort('blockedbyclient');}
   if(u.pathname!=='/api')return route.continue();
   const action=u.searchParams.get('action');let data={ok:true};
   if(action==='status')data={ok:true,authenticated:true,user:{username:'fixture-boss',displayName:'Fixture Boss'}};
   if(action==='subtasks')data={ok:true,issues:[{key:'FIX-1',project:'FIX',summary:'Fixture work',status:'In Progress'}]};
   if(action==='day-audit')data={ok:true,regularOccupiedMinutes:0,occupiedMinutes:0,freeMinutes:480,occupied:[],available:[],days:[]};
   if(action==='worklog-history')data={ok:true,items:[]};
   await route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  });
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('qjl:bulk-help:v1:fixture-boss','1'));
  await page.goto('http://127.0.0.1:4259');await page.waitForFunction(()=>state.filterLoaded);
  assert.equal(await page.locator('#bulkAutoAllocate').isChecked(),false);
  await page.evaluate(()=>openBulkAll());await page.waitForFunction(()=>!$('bulkCard').classList.contains('hidden'));
  await page.evaluate(()=>{$('bulkAutoAllocate').checked=true;resetBulkState();openBulkAll();});
  assert.equal(await page.locator('#bulkAutoAllocate').isChecked(),false,'Reopening resets automatic allocation');
  await page.evaluate(()=>{resetBulkState();state.submitInFlight=true;startLogProgress('single');updateLogProgress({percent:40,phase:'Đã kiểm tra giờ trống; đang ghi worklog'});});
  await page.locator('#stopLogProgressBtn').waitFor({state:'visible'});
  const panel=await page.locator('#logProgressPanel').boundingBox(),stop=await page.locator('#stopLogProgressBtn').boundingBox(),elapsed=await page.locator('#logProgressElapsed').boundingBox();
  assert(panel.x>=0&&panel.x+panel.width<=viewport.width+1&&panel.y>=0&&panel.y+panel.height<=viewport.height+1);
  assert(stop.x>elapsed.x&&Math.abs(stop.y-elapsed.y)<35,'Time left, stop right');
  assert.equal(await page.locator('#logProgressMeter').getAttribute('aria-valuenow'),'40');
  await page.evaluate(()=>{state.submitInFlight=false;finishLogProgress(true);});await page.waitForFunction(()=>!$('logProgressDialog').open,{timeout:5000});
  assert.equal(await page.locator('#stopLogProgressBtn').isVisible(),false);
  await page.evaluate(()=>{showAppUpdateBanner({waiting:{postMessage(){}}});paintAppUpdate(75,'Đang chờ phiên bản mới…');});
  assert.equal(await page.locator('#appUpdatePercent').textContent(),'75%');assert.equal(await page.locator('#appUpdateBanner #stopQueriesBtn').count(),0);
  await page.evaluate(()=>{dismissAppUpdate();window.fixtureBusy=QuickJiraBusy.begin('Đang cập nhật Sub-task…',{blocking:true});window.fixtureBusy.update({percent:55,detail:'Đã xác nhận thông tin trên Jira'});});
  await page.locator('#dataLoadingFeedback[data-visible]').waitFor();
  assert.equal(await page.locator('#dataLoadingPercent').textContent(),'55%');assert.equal(await page.locator('#dataLoadingFeedback #stopQueriesBtn').count(),0);
  await page.evaluate(()=>fixtureBusy());assert.deepEqual(errors,[]);await context.close();
 }
 console.log('Browser fixtures: desktop1440/mobile390/320; unchecked allocation on open/reopen; log progress/footer within viewport, elapsed left/stop right, closes after1s; update75% and generic-update55%, no stray stop. All non-local network destinations blocked.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
