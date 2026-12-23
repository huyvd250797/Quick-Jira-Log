'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const mime = { '.svg': 'image/svg+xml', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json' };
const csp = require('../../vercel.json').headers[0].headers.find(header => header.key === 'Content-Security-Policy').value;

process.env.APP_SESSION_SECRET='browser-boundary-fixture-at-least32-characters';
const jira=require('../../lib/jira'),guard=require('../../lib/worklog-guard'),cache=require('../../lib/app-cache');
let pausePreparation=false,releasePreparation,preparing=false,gate=null,releaseCommit,writes=0,transitions=0;
const issue=key=>({key,fields:{project:{key:'FIX'},summary:'Fixture',issuetype:{subtask:true},status:{name:'In Progress'}}});
jira.getIssue=async key=>{if(pausePreparation){preparing=true;await new Promise(r=>releasePreparation=r);}return issue(key);};
jira.getIssuesByKeys=async keys=>keys.map(issue);
jira.createWorklog=async()=>{const id=String(++writes);if(gate)await gate;return {id};};
jira.transitionIssueToDone=async()=>{transitions++;return {ok:true};};
guard.loadOccupiedRangesStable=async()=>({occupied:[],issueKeys:['FIX-1'],checkedWorklogs:0,sources:[]});
cache.invalidateWorklogCaches=async()=>{};
const realApi=require('../../api'),{createSessionCookie}=require('../../lib/session');
const fixtureCookie=createSessionCookie({mode:'basic',username:'boss-a',password:'fixture',me:{name:'boss-a'}}).split(';')[0];
let user = { username: 'boss-a', displayName: 'Boss A' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api') {
    res.setHeader('Content-Type', 'application/json');
    const action = url.searchParams.get('action');
    if(['worklog','bulk-worklog','operation-cancel'].includes(action)){
      req.headers.cookie=fixtureCookie;req.headers['x-forwarded-proto']='http';
      return realApi(req,res).catch(e=>{res.statusCode=500;res.end(e.message)});
    }
    return res.end(JSON.stringify({
      ok: true, authenticated: !!user, user,
      ...(action==='company-calendar'?{schemaVersion:1,revision:0,overrides:[],canEdit:false}:{}),
      ...(action === 'subtasks' ? { issues: [] } : { items: [], skipped: [] })
    }));
  }
  const filename = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (!filename.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(filename, (err, bytes) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream',
      'Content-Security-Policy': csp, 'Cache-Control': 'no-store' });
    res.end(err ? 'Missing' : bytes);
  });
});

async function open(page) {
  await page.locator('#settingsBtn').click();
  await page.locator('#seasonalOpenBtn').click();
  assert(await page.locator('#seasonalDialog').isVisible());
}

async function closeSettings(page) {
  await page.locator('#closeSettingsBtn').click();
  await page.waitForFunction(() => !document.body.classList.contains('settings-open'));
}

async function save(page) {
  await page.getByRole('button', {name: 'Lưu cài đặt'}).click();
  await page.waitForFunction(() => !document.getElementById('seasonalDialog').open);
  await closeSettings(page);
}


async function start(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage();page.setDefaultTimeout(8000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>state.user&&!document.body.classList.contains('booting'));
   const begin=async(action,id)=>page.evaluate(({action,id})=>{
    window.boundaryOutcome=null;startLogProgress(action==='worklog'?'single':'bulk',action==='worklog'?1:2);
    const item={key:'FIX-1',project:'FIX',description:'Fixture',timeSpent:'1h'},body={date:'2026-12-23',requestId:id,...(action==='worklog'?item:{items:[item,{...item,key:'FIX-2'}]})};
    api('/api?action='+action,{method:'POST',requestId:id,body:JSON.stringify(body),onProgress:updateLogProgress}).then(data=>{finishWorklogResult(data);window.boundaryOutcome={ok:true,data};}).catch(e=>{finishLogProgress(false,e);window.boundaryOutcome={code:e.code,message:e.message};});
   },{action,id});
   pausePreparation=true;preparing=false;writes=transitions=0;
   await begin('worklog','browser-stop-'+width);
   const deadline=Date.now()+4000;while(!preparing){assert(Date.now()<deadline);await new Promise(r=>setTimeout(r,5));}
   assert(await page.evaluate(()=>state.logProgress.percent<80&&!document.getElementById('stopLogProgressBtn').disabled));
   await page.click('#stopLogProgressBtn');
   await page.waitForFunction(()=>window.boundaryOutcome?.code==='OPERATION_CANCELLED');
   assert.equal(writes,0);assert.equal(transitions,0);pausePreparation=false;releasePreparation();
   await page.click('#closeLogProgressBtn');await page.waitForFunction(()=>!document.getElementById('logProgressDialog').open);
   for(const action of ['worklog','bulk-worklog']){
    writes=transitions=0;gate=new Promise(r=>releaseCommit=r);
    await begin(action,'browser-commit-'+width+'-'+action);
    await page.waitForFunction(()=>state.logProgress.commitLocked&&state.logProgress.percent>=80).catch(async e=>{console.error('Boundary diagnostics',width,action,await page.evaluate(()=>({outcome:window.boundaryOutcome,progress:state.logProgress,stopped:QuickJiraOperations.stopped})));throw e});
    assert(await page.locator('#stopLogProgressBtn').isDisabled());
    await page.evaluate(()=>QuickJiraOperations.stopLog());
    assert(await page.evaluate(()=>!QuickJiraOperations.stopped));
    releaseCommit();gate=null;
    await page.waitForFunction(()=>window.boundaryOutcome!==null);
    const result=await page.evaluate(()=>window.boundaryOutcome);assert(result.ok,JSON.stringify(result));assert(result.data.commitConfirmed);
    assert.equal(writes,action==='worklog'?1:2);assert.equal(transitions,writes);
    assert(await page.evaluate(()=>state.logProgress.percent===100));
    await page.waitForFunction(()=>!document.getElementById('logProgressDialog').open);
   }
   assert.deepEqual(errors,[]);await context.close();console.log('Browser boundary passed at '+width+'px');
  }
 }finally{releasePreparation?.();releaseCommit?.();await browser.close();server.close();}
}
start().catch(e=>{console.error(e);process.exit(1)});
