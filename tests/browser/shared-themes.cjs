const assert=require('node:assert/strict'),{chromium}=require('playwright'),{server}=require('./serve.cjs');
(async()=>{
await new Promise(r=>server.listen(4197,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox']});
for(const width of [1440,390]){
 let common=null,revision=0,posts=0;
 const C=require('../../lib/seasonal-calendar');
 const personal=C.normalize();personal.order=['programmer',...personal.order.filter(x=>x!=='programmer')];
 for(const id of C.ids)personal.rules[id].enabled=id==='programmer';
 personal.rules.programmer.schedule={repeat:false,start:'2020-01-01',end:'2030-12-31'};
 const pages=[];
 for(const username of ['HuyVD','other']){
  const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),page=await ctx.newPage();pages.push(page);
  await page.addInitScript(({username,personal})=>localStorage.setItem('qjl:seasonal:v1:'+username,JSON.stringify(personal)),{username,personal});
  page.on('pageerror',e=>{throw e});
  await page.route('**/api?*',async route=>{
   const action=new URL(route.request().url()).searchParams.get('action');let d={ok:true,items:[],issues:[]};
   if(action==='status')d={ok:true,authenticated:true,user:{username,displayName:username}};
   if(action==='company-calendar')d={ok:true,schemaVersion:1,revision:0,overrides:[],canEdit:username==='HuyVD'};
   if(action==='theme-calendar'){
    if(route.request().method()==='POST'){
     assert.equal(username,'HuyVD');const body=route.request().postDataJSON();
     if(body.revision!==revision){await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({ok:false,error:'Lịch chung đã đổi'})});return;}
     common=body.config;revision++;posts++;
    }
    d={ok:true,config:common,revision,canEdit:username==='HuyVD'};
   }
   await route.fulfill({contentType:'application/json',body:JSON.stringify(d)});
  });
  await page.goto('http://127.0.0.1:4197');await page.waitForFunction(()=>!document.body.classList.contains('booting'));
  await page.waitForFunction(()=>document.documentElement.dataset.seasonal==='programmer');
  await page.locator('#settingsBtn').click();await page.locator('#seasonalOpenBtn').click();
  assert(await page.locator('#seasonalSharedFields').isVisible());assert(await page.locator('#seasonalEnabled').isVisible());
  if(username==='other')assert(await page.locator('#seasonalCommonToggleRow').isHidden());
  else await page.waitForFunction(()=>!document.getElementById('seasonalCommonToggleRow').hidden);
 }
 const [admin,user]=pages;
 const save=async page=>{
  await page.locator('#seasonalSaveStatus').evaluate(e=>e.textContent='');
  await page.locator('#seasonalForm button[type=submit]').evaluate(e=>e.click());
  await page.waitForFunction(()=>document.getElementById('seasonalSaveStatus').textContent.includes('thành công'));
  assert(await page.locator('#seasonalDialog').isVisible());
 };
 await admin.selectOption('#seasonalTheme','vacation');
 await admin.locator('#seasonalEnabled').check();
 await admin.selectOption('#seasonalScheduleType','specific');
 await admin.locator('#seasonalOnceStart').fill('2020-01-01');await admin.locator('#seasonalOnceEnd').fill('2030-12-31');
 await admin.locator('#seasonalUp').evaluate(e=>{while(!e.disabled)e.click()});
 await admin.locator('#seasonalCommonEnabled').check();await save(admin);
 assert.equal(common.applyShared,true);
 await user.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await user.waitForFunction(()=>document.documentElement.dataset.seasonal==='vacation');
 // Personal form and selected values survive shared sync, save never writes common API.
 assert.equal(await user.locator('#seasonalTheme').inputValue(),'programmer');
 await user.selectOption('#seasonalFallback','plain');const n=posts;await save(user);assert.equal(posts,n);
 assert.equal(await user.evaluate(()=>JSON.parse(localStorage.getItem('qjl:seasonal:v1:other')).rules.programmer.schedule.start),'2020-01-01');
 await admin.locator('#seasonalCommonEnabled').uncheck();
 await admin.evaluate(()=>document.querySelector('#seasonalDialog .seasonal-settings-scroll').scrollTop=120);
 const top=await admin.locator('#seasonalDialog .seasonal-settings-scroll').evaluate(e=>e.scrollTop);await save(admin);
 assert.equal(await admin.locator('#seasonalDialog .seasonal-settings-scroll').evaluate(e=>e.scrollTop),top);
 await user.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await user.waitForFunction(()=>document.documentElement.dataset.seasonal==='programmer');
 // Enable again with unchanged dates and disable again to verify roundtrip retention.
 await admin.locator('#seasonalCommonEnabled').check();await save(admin);
 await user.evaluate(()=>window.dispatchEvent(new Event('focus')));await user.waitForFunction(()=>document.documentElement.dataset.seasonal==='vacation');
 await admin.locator('#seasonalCommonEnabled').uncheck();await save(admin);
 await user.evaluate(()=>window.dispatchEvent(new Event('focus')));await user.waitForFunction(()=>document.documentElement.dataset.seasonal==='programmer');
 assert.equal(await user.evaluate(()=>JSON.parse(localStorage.getItem('qjl:seasonal:v1:other')).fallback),'plain');
 // Dirty admin draft cannot overwrite remote changes.
 await admin.locator('#seasonalEndTime').fill('23:58');revision++;const old=posts;
 await admin.evaluate(()=>window.dispatchEvent(new Event('focus')));await admin.waitForTimeout(100);
 await admin.locator('#seasonalForm button[type=submit]').evaluate(e=>e.click());
 await admin.waitForFunction(()=>document.getElementById('seasonalError').textContent.includes('đổi'));assert.equal(posts,old);
 console.log(width+'px personal editing, HuyVD-only common switch, override on/off restoration, retained draft/scroll, CAS passed');
 for(const page of pages)await page.context().close();
}
await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
