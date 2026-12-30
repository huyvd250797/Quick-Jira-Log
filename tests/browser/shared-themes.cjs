const assert=require('node:assert/strict'),{chromium}=require('playwright'),{server}=require('./serve.cjs');
(async()=>{
await new Promise(r=>server.listen(4197,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox']});
let common=null,revision=0;
for(const width of [1440,390])for(const username of ['HuyVD','other']){
 const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api?*',async route=>{
  const action=new URL(route.request().url()).searchParams.get('action');let d={ok:true,items:[],issues:[]};
  if(action==='status')d={ok:true,authenticated:true,user:{username,displayName:username}};
  if(action==='company-calendar')d={ok:true,schemaVersion:1,revision:0,overrides:[],canEdit:username==='HuyVD'};
  if(action==='theme-calendar'){
   if(route.request().method()==='POST'){assert.equal(username,'HuyVD');const body=route.request().postDataJSON();if(body.revision!==revision){await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({ok:false,error:'Lịch chung đã đổi'})});return;}common=body.config;revision++;}
   d={ok:true,config:common,revision,canEdit:username==='HuyVD'};
  }
  await route.fulfill({contentType:'application/json',body:JSON.stringify(d)});
 });
 await page.goto('http://127.0.0.1:4197');
 await page.waitForFunction(()=>!document.body.classList.contains('booting'));
 await page.locator('#settingsBtn').click();
 if(username==='HuyVD')await page.waitForFunction(()=>!document.getElementById('companyCalendarSection').hidden);
 else assert(await page.locator('#companyCalendarSection').isHidden());
 await page.locator('#seasonalOpenBtn').click();
 if(username==='HuyVD'){
  await page.waitForFunction(()=>!document.getElementById('seasonalSharedFields').hidden);
  await page.selectOption('#seasonalTheme','vacation');
  await page.selectOption('#seasonalScheduleType','specific');
  await page.evaluate(()=>{
   for(const [id,v]of [['seasonalOnceStart','2026-12-01'],['seasonalOnceEnd','2027-12-31'],['seasonalStartTime','00:00'],['seasonalEndTime','23:59']]){
    const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));
   }
  });
  await page.locator('#seasonalForm button[type=submit]').click();
  await page.waitForFunction(()=>document.getElementById('seasonalSaveStatus').textContent.includes('thành công'));
  assert(await page.locator('#seasonalDialog').isVisible());assert.equal(await page.locator('#seasonalTheme').inputValue(),'vacation');
  await page.evaluate(()=>document.querySelector('#seasonalDialog .seasonal-settings-scroll').scrollTop=120);
  const top=await page.locator('#seasonalDialog .seasonal-settings-scroll').evaluate(e=>e.scrollTop);
  const prev=revision;
  await page.locator('#seasonalForm button[type=submit]').evaluate(e=>e.click());
  await page.waitForFunction(()=>!document.querySelector('#seasonalForm button[type=submit]').disabled);
  assert.equal(revision,prev+1);assert(await page.locator('#seasonalDialog').isVisible());
  assert.equal(await page.locator('#seasonalDialog .seasonal-settings-scroll').evaluate(e=>e.scrollTop),top);
  await page.evaluate(()=>{const el=document.getElementById('seasonalEndTime');el.value='23:58';el.dispatchEvent(new Event('input',{bubbles:true}));});
  revision++;const external=revision;
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(80);
  await page.locator('#seasonalForm button[type=submit]').evaluate(e=>e.click());
  await page.waitForFunction(()=>document.getElementById('seasonalError').textContent.includes('đổi'));
  assert.equal(revision,external);assert(await page.locator('#seasonalDialog').isVisible());
 }else{
  assert(await page.locator('#seasonalSharedFields').isHidden());assert(await page.locator('#seasonalEnabled').isHidden());
  await page.waitForFunction(()=>document.documentElement.dataset.seasonal==='vacation');
  await page.locator('#seasonalForm button[type=submit]').click();
  await page.waitForFunction(()=>document.getElementById('seasonalSaveStatus').textContent.includes('thành công'));
  assert(await page.locator('#seasonalDialog').isVisible());
 }
 assert.deepEqual(errors,[]);
 console.log(width+'px '+username+' rights, shared theme, repeated save stays open passed');
 await ctx.close();
}
await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
