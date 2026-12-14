'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),api=require('../../api'),{createSessionCookie}=require('../../lib/session');
const root=path.resolve(__dirname,'../..'),original=global.fetch;let browser,server,holdLogs=false,holdKey='',logCalls=[],held=[],mode='',historyHeld=[],holdHistory=false,subtaskHeld=[],holdSubtasks=false,holdWrite=false,writeHeld=[];
const release=()=>{holdLogs=false;for(const r of held.splice(0))r();};
(async()=>{
 process.env.APP_SESSION_SECRET='background-browser-test-secret-at-least-32';
 const cookie=createSessionCookie({mode:'basic',username:'boss',password:'fixture',me:{name:'boss',displayName:'Boss'}}).split(';')[0],eq=cookie.indexOf('=');
 global.fetch=async(url,opts={})=>{const u=new URL(url),p=u.pathname,m=opts.method||'GET';assert.equal(u.origin,'https://task.ascvn.com.vn');
  if(p.includes('/timesheet/'))return Response.json({}, {status:404});
  if(p==='/rest/api/2/project')return Response.json([{key:'CAL',name:'Dự án kiểm thử'},{key:'OTHER',name:'Dự án khác'}]);
  if(p==='/rest/api/2/status'||p==='/rest/api/2/issuetype')return Response.json([]);
  if(p==='/rest/api/2/search'){const b=m==='POST'?JSON.parse(opts.body):Object.fromEntries(u.searchParams);const project=b.jql.includes('project = "CAL"')?'CAL':b.jql.includes('project = "OTHER"')?'OTHER':'';
   const issues=[['CAL-1',true],['CAL-2',true],['OTHER-1',false]].filter(([key])=>!project||key.startsWith(project+'-')).map(([key,subtask])=>({key,fields:{summary:'Nội dung <script>an toàn</script>',project:{key:key.split('-')[0]},issuetype:{subtask}}}));if(mode==='seeded')for(const i of issues){const id=i.key==='CAL-1'?'100':'300',w={id,author:{key:'a',displayName:'Thành viên A'},started:'2026-10-22T08:00:00.000+0700',timeSpentSeconds:3600,comment:'Log theo ngày'};
   i.fields.worklog=i.key==='CAL-2'?{startAt:0,total:0,worklogs:[]}:i.key==='CAL-1'?{startAt:0,total:2,worklogs:[w,{...w,id:'101',author:{key:'b',displayName:'Thành viên B'},started:'2012-01-01T08:00:00.000+0700',timeSpentSeconds:1800}]}:{startAt:0,total:20,worklogs:[w]};
   }return Response.json({startAt:0,total:issues.length,issues});}
  if(p.includes('/1.0/worklog/')){if(mode!=='slowOT')return Response.json({}, {status:404});await new Promise(r=>setTimeout(r,400));const id=p.split('/').at(-1);return Response.json({id,workLogAttributes:[{attrTypeId:1,attrValue:Number(id)%2?'yes':'no'}]});}
  if(p.endsWith('/worklog')){
   logCalls.push(p);if(holdLogs&&(!holdKey||p.includes(holdKey)))await new Promise(r=>held.push(r));if(mode==='partial'&&p.includes('CAL-2'))return Response.json({}, {status:403});
   const id=p.includes('CAL-1')?'100':p.includes('CAL-2')?'200':'300',start=Number(u.searchParams.get('startAt'));
   if(mode==='slowOT'){const count=p.includes('CAL-1')?75:p.includes('CAL-2')?75:50;return Response.json({startAt:start,total:count,worklogs:Array.from({length:count},(_,i)=>({id:String(Number(id)+i),author:{key:'a',displayName:'Thành viên A'},started:'2026-10-22T08:00:00.000+0700',timeSpentSeconds:60,comment:'ETA fixture'}))});}
   const rows=start===0?[{id,author:{key:'a',displayName:'Thành viên A'},started:'2026-10-22T08:00:00.000+0700',timeSpentSeconds:3600,comment:'Log theo ngày'},...(id==='100'?[{id:'101',author:{key:'b',displayName:'Thành viên B'},started:'2012-01-01T08:00:00.000+0700',timeSpentSeconds:1800,comment:'Log cũ'}]:[])]:[];
   return Response.json({startAt:start,total:rows.length,worklogs:rows});
  }
  if(p.endsWith('/attr'))return mode==='slowOT'?Response.json([{id:1,name:'Over Time?',type:'BOOL',enabled:true}]):Response.json({}, {status:403});
  throw Error('Unexpected '+m+' '+p);
 };
 const csp=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'))).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
 server=http.createServer(async(req,res)=>{req.headers['x-forwarded-proto']='http';const u=new URL(req.url,'http://localhost'),a=u.searchParams.get('action');
  if(u.pathname==='/api'){
   if(['status','project-stats','jira-search-options','calendar-users'].includes(a))return api(req,res).catch(e=>{res.writeHead(500,{'content-type':'application/json'});res.end(JSON.stringify({ok:false,error:e.message}));});
   if(a==='worklog-history'&&holdHistory)await new Promise(r=>historyHeld.push(r));if(a==='subtasks'&&holdSubtasks)await new Promise(r=>subtaskHeld.push(r));if(a==='qa-write'&&holdWrite)await new Promise(r=>writeHeld.push(r));
   const data=a==='subtasks'?{ok:true,issues:[{key:'CAL-1',project:'CAL',summary:'Test',status:'Open'}]}:a==='worklog-history'?{ok:true,items:[],skipped:[]}:a==='day-audit'?{ok:true,occupied:[],available:[],regularOccupiedMinutes:0}:{ok:true};
   res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify(data));
  }
  const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{res.writeHead(err?404:200,{'content-security-policy':csp,'content-type':({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream'});res.end(err?'missing':data);});
 });
 await new Promise(r=>server.listen(4239,'127.0.0.1',r));browser=await chromium.launch({headless:true,executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox']});

 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,serviceWorkers:'block'});await ctx.addCookies([{name:cookie.slice(0,eq),value:cookie.slice(eq+1),domain:'127.0.0.1',path:'/'}]);const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4239');await page.waitForFunction(()=>!document.body.classList.contains('booting'));await page.waitForFunction(()=>QuickJiraBusy.count===0);
  await page.evaluate(()=>{const filler=document.createElement('div');filler.style.height='1800px';document.body.append(filler);window.scrollTo({left:0,top:250,behavior:'instant'});});
  await page.evaluate(()=>QuickJiraProjectReport.open());
  await page.selectOption('#psPeriod','custom');await page.locator('#psFrom').fill('2026-10-01');await page.locator('#psTo').fill('2026-10-31');await page.locator('#psLoad').click();await page.waitForFunction(()=>!QuickJiraProjectReport.running&&QuickJiraProjectReport.snapshot().items.length>0);
  const snap=await page.evaluate(()=>QuickJiraProjectReport.snapshot());assert.equal(snap.items.length,3);assert((await page.locator('#psProjectBreakdown').innerText()).includes('dự án'));
  await page.locator('#psFiltersToggle').click();assert(await page.locator('#psForm').isHidden());await page.locator('#psFiltersToggle').click();assert(await page.locator('#psForm').isVisible());
  await page.locator('#psCharts').click();assert(await page.locator('#analyticsDialog').isVisible());
  await page.selectOption('#analyticsReport','effort');assert(await page.locator('.analytics-bar-row').count()>0);await page.locator('.analytics-bar-row').first().click();assert(await page.locator('#analyticsDetailDialog').isVisible());
  await page.keyboard.press('Escape');assert(await page.locator('#analyticsDetailDialog').isVisible());await page.locator('#analyticsDetailClose').click();
  await page.selectOption('#analyticsGroup','matrix');assert(await page.locator('#analyticsChart table').isVisible());
  await page.selectOption('#analyticsReport','trend');await page.locator('#analyticsCompare').click();await page.waitForFunction(()=>!document.getElementById('analyticsCompare').disabled);assert(!(await page.locator('#analyticsStatus').innerText()).includes('Chưa so sánh được'));
  await page.keyboard.press('Escape');assert(await page.locator('#analyticsDialog').isVisible());await page.locator('#analyticsClose').click();assert(await page.locator('#projectStatsDialog').isVisible());assert.equal(await page.locator('#psFrom').inputValue(),'2026-10-01');assert.equal(await page.evaluate(()=>document.body.style.top),'-250px');
  await page.locator('#psClose').click();await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>scrollY),250);assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('Analytics browser: desktop/mobile filters hide/show, project hours, fullscreen chart modes, detail drilldown, comparison, X-only close, background lock and restored outer scroll passed.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{release();global.fetch=original;if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
