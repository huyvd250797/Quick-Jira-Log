const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { server } = require('./serve.cjs');
(async () => {
  await new Promise(r => server.listen(4193, '127.0.0.1', r));
  const browser = await chromium.launch({ ...(process.env.QJL_CHROMIUM_PATH ? { executablePath: process.env.QJL_CHROMIUM_PATH } : {}), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 683 }]) {
    const context = await browser.newContext({ viewport, serviceWorkers: 'block', timezoneId: 'Asia/Ho_Chi_Minh' });
    const page = await context.newPage(), errors = [], calls = [];
    let failed = false, partial = false, slow = false, fieldDenied = false, patchCount = 0, failMonth='',unknownOt=false,splitMonth='';
    let logs = [];
    const make = (id, date, minutes, extra = {}) => ({ id: String(id), key: `EPU01-${id}`, project: 'EPU01', summary: 'Hỗ trợ vận hành và trao đổi yêu cầu nghiệp vụ với nhà trường', description: 'Mô tả worklog', date, start: '08:00', end: '09:00', minutes, timeSpentSeconds: minutes * 60, issueType: 'Sub-task', issueTypeId: '5', subtaskTypeKnown: true, subtaskType: 'Supporting', subtaskTypeId: '101', subtaskTypeFieldId: 'customfield_12345', isSubtask: true, overtimeKnown: true, overtime: false, ...extra });
    for (let i = 0; i < 5; i++) logs.push(make(i + 1, `2026-10-${12 + i}`, 480));
    logs.push(make(6, '2026-10-16', 120, { overtime: true, start: '17:30', end: '19:30', subtaskType: 'Testing', subtaskTypeId: '102', project: 'INTRACOM01' }));
    logs.push(make(7, '2026-09-01', 90, { subtaskType: 'Developing', subtaskTypeId: '103' }));
    page.on('pageerror', e => {errors.push(e.message);console.error('PAGE',e.message)});
    await page.addInitScript(() => { const D = Date; window.Date = class extends D { constructor(...args) { super(...args.length ? args : ['2026-10-16T13:00:00Z']); } static now() { return D.parse('2026-10-16T13:00:00Z'); } }; });
    await page.route('**/api?*', async route => {
      const u = new URL(route.request().url()), action = u.searchParams.get('action'); calls.push(u.toString());
      let data = { ok: true }, status = 200;
      if (action === 'status') data = { ok: true, authenticated: true, user: { displayName: 'Boss', username: 'boss' } };
      if (action === 'company-calendar') data={ok:true,schemaVersion:1,revision:0,overrides:[],canEdit:false};
      if (action === 'subtasks') data = { ok: true, issues: [] };
      if (action === 'day-audit') data = { ok: true, regularOccupiedMinutes: 0, occupiedMinutes: 0, freeMinutes: 480, occupied: [], available: [] };
      if(action==='summary-page'){
        const from=u.searchParams.get('from'),to=u.searchParams.get('to'),phase=u.searchParams.get('phase');
        if(slow)await new Promise(r=>setTimeout(r,150));
        if(failed||partial||(failMonth&&from.startsWith(failMonth))){status=403;data={ok:false,error:'Jira từ chối quyền đọc dữ liệu của khoảng này.',code:'SUMMARY_PERMISSION'};}
        else if(phase==='timesheet'&&splitMonth&&from.startsWith(splitMonth)&&(Date.parse(to)-Date.parse(from))/86400000>7){status=504;data={ok:false,error:'Timeout fixture',code:'SUMMARY_TIMEOUT'};}
        else{
          const rows=logs.filter(x=>x.date>=from&&x.date<=to);
          if(phase==='timesheet')data={ok:true,supported:true,items:rows};
          else if(phase==='date'||phase==='recent'||phase==='any-date'){
            const keys=[...new Set(rows.map(x=>x.key))],start=Number(u.searchParams.get('startAt')),size=Number(u.searchParams.get('pageSize')),slice=keys.slice(start,start+size);
            data={ok:true,keys:slice,total:keys.length,nextStartAt:start+slice.length,hasMore:start+slice.length<keys.length};
          }else{const rowsForKey=rows.filter(x=>x.key===u.searchParams.get('key')),start=Number(u.searchParams.get('startAt')),size=Number(u.searchParams.get('pageSize')),slice=rowsForKey.slice(start,start+size);
            data={ok:true,items:slice,ids:slice.map(x=>x.id),total:rowsForKey.length,nextStartAt:start+slice.length,hasMore:start+slice.length<rowsForKey.length};}
          if(unknownOt&&data.items){data.items=data.items.map(x=>({...x,overtimeKnown:false,overtime:false}));data.sourceDetails={overtimeUnavailable:data.items.length};}
        }
      }
      if (action === 'worklog-history') {
        if (slow) await new Promise(r => setTimeout(r, 150));
        if (failed || (failMonth&&u.searchParams.get('date').startsWith(failMonth))) { status = 502; data = { ok: false, error: 'Jira tạm thời không phản hồi.' }; }
        else data = { ok: true, items: logs.filter(x => x.date >= u.searchParams.get('date') && x.date <= (u.searchParams.get('endDate') || u.searchParams.get('date'))), skipped: partial ? [{ key: 'MISSING-1' }] : [] };
        if(unknownOt&&data.items){data.items=data.items.map(x=>({...x,overtimeKnown:false,overtime:false}));data.sourceDetails={overtimeUnavailable:data.items.length};}
        if (fieldDenied && data.items) { data.items = data.items.map(x=>({...x,subtaskTypeKnown:false,subtaskType:'',subtaskTypeId:''})); data.sourceDetails={subtaskTypeField:{ok:false,message:'Chưa đọc được trường Sub-task Type trên Jira.'},subtaskTypeUnavailable:data.items.length}; }
      }
      if (action === 'worklog-correction') {
        const payload = route.request().postDataJSON();
        if (route.request().method() === 'PATCH') {
          const found = logs.find(x => x.id === payload.worklogId);
          found.minutes = 60; found.timeSpentSeconds = 3600; found.date = payload.date; found.description = payload.description; found.overtime = payload.overtime; patchCount++;
          data = { ok: true, worklogVerified: true, overtimeVerified: true };
        } else logs = logs.filter(x => x.id !== payload.worklogId);
      }
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
    });

    logs.push(make(90,'2026-01-01',60),make(91,'2026-12-31',120),make(92,'2025-12-31',999),make(93,'2027-01-01',999));
    await page.goto('http://127.0.0.1:4193');
    await page.waitForFunction(()=>!document.body.classList.contains('booting'));
    await page.locator(viewport.width>=900?'#plannerBtn':'#mobilePlannerBtn').click();
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading);
    slow=true;
    await page.locator('#summaryYearBtn').click();
    await page.waitForFunction(()=>state.summary.loading&&state.summary.completed>0);
    assert(await page.locator('#summaryContent').isHidden());
    assert(await page.locator('#summaryLoading').isVisible());
    const percentage=Number(await page.locator('#summaryLoadingMeter').getAttribute('aria-valuenow'));
    assert(percentage>0&&percentage<100);
    assert((await page.locator('#summaryLoadingNote').textContent()).includes('tháng'));
    
    await page.waitForFunction(()=>state.summary.mode==='year'&&state.summary.loaded&&!state.summary.loading);
    assert((await page.locator('#summaryRangeLabel').textContent()).includes('01/01/2026 – 31/12/2026'));
    assert.equal(await page.locator('#summaryTotal').textContent(),'46h 30m');
    slow=false;
    const ranges=await page.evaluate(()=>({r:summaryRange(),items:state.summary.items.map(x=>x.date)}));
    assert(!ranges.items.includes('2025-12-31')&&!ranges.items.includes('2027-01-01'));
    const yearCalls=calls.filter(x=>x.includes('worklog-history')&&x.includes('endDate='));
    for(const url of yearCalls){const q=new URL(url).searchParams;assert((Date.parse(q.get('endDate'))-Date.parse(q.get('date')))/86400000<=30)}
    await page.locator('#summaryProject').selectOption('INTRACOM01');
    assert.equal(await page.locator('#summaryTotal').textContent(),'2h');
    await page.locator('#summaryProject').selectOption('');
    await page.locator('#summaryProjects button').first().click();
    assert((await page.locator('#summaryDetailRange').textContent()).startsWith('Năm'));
    await page.locator('#summaryCloseDetailBtn').click();
    await page.locator('#summaryPrevBtn').click();
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading&&summaryRange().start==='2025-01-01');
    assert.equal(await page.locator('#summaryTotal').textContent(),'16h 39m');
    await page.locator('#summaryNextBtn').click();
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading&&summaryRange().start==='2026-01-01');
    await page.evaluate(()=>{state.summary.date='2028-02-29';changeSummaryPeriod('year',1)});
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading&&state.summary.date==='2029-02-28');
    assert.deepEqual(await page.evaluate(()=>summaryRange()),{start:'2029-01-01',end:'2029-12-31'});
    await page.locator('#summaryTodayBtn').click();
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading&&summaryRange().start==='2026-01-01');
    await page.locator('#summaryMonthBtn').click();
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading&&state.summary.mode==='month');
    assert((await page.locator('#summaryRangeLabel').textContent()).startsWith('Tháng'));
    assert.equal(await page.locator('#summaryTotal').textContent(),'42h');
    await page.locator('#summaryYearBtn').click();await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading&&state.summary.mode==='year');
    partial=true;await page.locator('#summaryRefreshBtn').click();
    await page.waitForFunction(()=>state.summary.partial&&!state.summary.loading);
    assert((await page.locator('#summaryState').textContent()).includes('Chưa tải đủ'));
    assert(await page.locator('#summaryContent').isHidden());
    assert.notEqual(await page.locator('#summaryLoadingMeter').getAttribute('aria-valuenow'),'100');
    partial=false;await page.locator('#summaryRefreshBtn').click();
    await page.waitForFunction(()=>state.summary.loaded&&!state.summary.loading);
    assert(await page.locator('#summaryContent').isVisible());
    assert.equal(await page.locator('#summaryLoadingMeter').getAttribute('aria-valuenow'),'100');
    await page.waitForFunction(()=>document.getElementById('summaryLoading').hidden);
    unknownOt=true;await page.locator('#summaryRefreshBtn').click();
    await page.waitForFunction(()=>!state.summary.loading&&state.summary.loaded);
    assert(await page.locator('#summaryContent').isVisible());
    assert((await page.locator('#summaryUnknown').textContent()).includes('Chưa xác định OT'));
    assert.equal(await page.locator('#summaryTotal').textContent(),'46h 30m');
    assert.equal(await page.locator('#summaryRegular').textContent(),'—');
    unknownOt=false;
    failMonth='2026-11';await page.locator('#summaryRefreshBtn').click();
    await page.waitForFunction(()=>!state.summary.loading&&state.summary.partial);
    assert(await page.locator('#summaryContent').isHidden());
    assert((await page.locator('#summaryProblemList').textContent()).includes('01/11/2026'));
    const beforeRetry=calls.length;failMonth='';
    await page.locator('#summaryRetryPartsBtn').click();
    await page.waitForFunction(()=>!state.summary.loading&&state.summary.loaded);
    const retryCalls=calls.slice(beforeRetry).filter(x=>x.includes('summary-page'));
    assert(retryCalls.length>0);assert(retryCalls.every(x=>new URL(x).searchParams.get('from')==='2026-11-01'));
    assert.equal(await page.locator('#summaryTotal').textContent(),'46h 30m');
    assert(await page.locator('#summaryProblems').isHidden());
    splitMonth='2026-10';const beforeSplit=calls.length;
    await page.locator('#summaryRefreshBtn').click();await page.waitForFunction(()=>!state.summary.loading&&state.summary.loaded);
    assert.equal(await page.locator('#summaryTotal').textContent(),'46h 30m');
    assert(calls.slice(beforeSplit).filter(x=>x.includes('summary-page')&&new URL(x).searchParams.get('from').startsWith('2026-10')).length>4);
    splitMonth='';
    await page.screenshot({path:path.resolve(__dirname,'../../../summary-compact-'+viewport.width+'.png')});
    failed=true;await page.locator('#summaryRefreshBtn').click();
    await page.waitForFunction(()=>!state.summary.loading&&state.summary.partial);
    assert(await page.locator('#summaryContent').isHidden());
    assert(await page.locator('#summaryLoading').isHidden());
    assert.notEqual(await page.locator('#summaryLoadingMeter').getAttribute('aria-valuenow'),'100');
    assert((await page.locator('#summaryProblemList').textContent()).includes('quyền'));
    assert(await page.locator('#summaryYearBtn').isVisible());
    assert.equal(await page.locator('#summaryYearBtn').getAttribute('aria-pressed'),'true');
    assert(await page.locator('#summaryYearBtn').evaluate(e=>e.getBoundingClientRect().right<=innerWidth));
    console.log('Summary '+viewport.width+'px passed compact totals, OT-only warnings, one-month retry only, full-error diagnostics, annual/navigation/detail regression');
    await context.close();
  }
  await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
