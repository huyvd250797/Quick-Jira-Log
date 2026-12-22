import fs from 'node:fs';
import {chromium as pw} from 'playwright';
import assert from 'node:assert/strict';
// Run from the project root with Playwright and Chromium installed. All Jira responses are local fixtures.
const browser=await pw.launch({headless:true});
try{
const p=await browser.newPage({serviceWorkers:'block'});
p.setDefaultTimeout(4500);
p.on('pageerror',e=>console.error(e.message));
let user=null,delay=0;
await p.route('**/*',async r=>{
 const u=new URL(r.request().url());if(u.hostname!=='127.0.0.1')return r.abort();
 if(u.pathname!='/api') {const file='.'+(u.pathname==='/'?'/index.html':u.pathname);return fs.existsSync(file)?r.fulfill({path:file}):r.abort();}
 const a=u.searchParams.get('action');
 if(a==='login'){await new Promise(r=>setTimeout(r,delay)); user={username:'test',displayName:'Demo'};}
 return r.fulfill({json:{ok:true,user,authenticated:!!user,issues:[],items:[],skipped:[]}});
});
for(delay of [0,700]){
 user=null;await p.goto('http://127.0.0.1:8765/');
 await p.locator('#username').fill('test');await p.locator('#password').fill('mock');
 await p.locator('#rememberLogin').uncheck();await p.locator('#loginBtn').click();
 await p.waitForSelector('#operationCompleteDialog[open]');
 assert.equal(await p.locator('#operationCompleteDialog h2').textContent(),'Đăng nhập thành công');
 await p.waitForSelector('#operationCompleteDialog[open]',{state:'hidden'});console.log('login passed',delay);
}
for(const width of [390,1366]){
 await p.setViewportSize({width,height:844});
 for(const mode of ['dark','light']) for(const id of ['christmas','newyear','wealth','valentine','qixi','kitchen','programmer','eve']) for(const effect of [0,1]){
 let info=await p.evaluate(async({id,mode,effect})=>{
 const root=document.documentElement;
 root.dataset.theme=mode;root.dataset.seasonal=id;
 root.toggleAttribute('data-dashboard-night',QuickJiraDashboardSeasonal.isNight(id));
 root.setAttribute('data-seasonal-motion','');
 const home=document.querySelector('#seasonalHomeScene');
 QuickJiraSeasonalScenes.mount(home,id,effect);
 const img=home.querySelector(id==='christmas'?'.collection-backdrop-'+mode:'img');await img.decode();
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 for(let k=0;k<15&&home.firstChild.hasAttribute("data-collection-paused");k++)await new Promise(r=>setTimeout(r,35));
 let box=img.getBoundingClientRect();let anim=home.getAnimations({subtree:true});
 const fx=home.querySelector('.festival-fx');
 if(fx){
   const snapshot=fx.toDataURL();
   await new Promise(r=>setTimeout(r,120));
   if(snapshot===fx.toDataURL()) throw Error('No canvas motion '+id+' '+mode);
   root.removeAttribute('data-seasonal-motion');
   await new Promise(r=>setTimeout(r,60));
   const paused=fx.toDataURL();
   await new Promise(r=>setTimeout(r,80));
   if(paused!==fx.toDataURL()||getComputedStyle(fx).visibility!=='hidden')throw Error('Pause failed '+id);
   root.setAttribute('data-seasonal-motion','');
   return [box.width,box.height,1,1];
 }
 return [box.width,box.height,anim.length,anim.filter(a=>a.playState==='running').length,home.firstChild.outerHTML.slice(0,130),document.querySelector('dialog[open]')?.id];
 },{id,mode,effect});
 if(info[0]<100||!info[3])throw Error(JSON.stringify([width,mode,id,effect,info]));
 }
 console.log('32 scenes passed',width);
}
for(const id of ['kitchen','wealth','christmas']){
 const times = await p.evaluate(async id=>{
   const home=document.getElementById('seasonalHomeScene'), root=document.documentElement;
   root.dataset.seasonal=id;root.dataset.theme='light';
   QuickJiraSeasonalScenes.mount(home,id,id==='wealth'?1:0);
   await new Promise(r=>setTimeout(r,250));
   const fx=home.querySelector('canvas');
   const a=fx.toDataURL();
   let draws=0,ms=0;
   const orig=CanvasRenderingContext2D.prototype.clearRect;
   CanvasRenderingContext2D.prototype.clearRect=function(...args){
     if(this.canvas===fx){const start=performance.now();draws++;queueMicrotask(()=>{ms+=performance.now()-start;});}
     return orig.apply(this,args);
   };
   const start=performance.now();await new Promise(r=>setTimeout(r,2400));const elapsed=performance.now()-start,fps=draws*1000/elapsed;
   if(a===fx.toDataURL())throw Error('No motion '+id);
   await new Promise(r=>setTimeout(r,100));
   const d=document.createElement('dialog');document.body.append(d);d.showModal();
   await new Promise(r=>setTimeout(r,100));const count=draws;
   await new Promise(r=>setTimeout(r,150));if(draws!==count)throw Error('Modal pause failed');
   d.close();d.remove();
   await new Promise(r=>setTimeout(r,160));if(draws<=count)throw Error('resume failed');
   if(id==='christmas'){
     root.dataset.theme='dark';
     await new Promise(r=>setTimeout(r,80));
     if(home.querySelector('.collection-backdrop-light').offsetWidth||!home.querySelector('.collection-backdrop-dark').offsetWidth)throw Error('Wrong art');
   }
   CanvasRenderingContext2D.prototype.clearRect=orig;
   return {elapsed,draws,fps,meanMs:ms/draws};
 },id);
 console.log(id,times);
}
await p.emulateMedia({reducedMotion:'reduce'});
await p.waitForSelector('#seasonalHomeScene [data-collection-paused]',{state:'attached'});
console.log('Reduced motion OK');
}finally{await browser.close()}
