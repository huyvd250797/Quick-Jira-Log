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
 for(const mode of ['dark','light']) for(const id of ['newyear','wealth','valentine','qixi','kitchen','programmer','eve']) for(const effect of [0,1]){
 let info=await p.evaluate(async({id,mode,effect})=>{
 const root=document.documentElement;
 root.dataset.theme=mode;root.dataset.seasonal=id;
 root.toggleAttribute('data-dashboard-night',QuickJiraDashboardSeasonal.isNight(id));
 root.setAttribute('data-seasonal-motion','');
 const home=document.querySelector('#seasonalHomeScene');
 QuickJiraSeasonalScenes.mount(home,id,effect);
 const img=home.querySelector('img');await img.decode();
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 for(let k=0;k<15&&home.firstChild.hasAttribute("data-collection-paused");k++)await new Promise(r=>setTimeout(r,35));
 let box=img.getBoundingClientRect();let anim=home.getAnimations({subtree:true});
 return [box.width,box.height,anim.length,anim.filter(a=>a.playState==='running').length,home.firstChild.outerHTML.slice(0,130),document.querySelector('dialog[open]')?.id];
 },{id,mode,effect});
 if(info[0]<100||!info[3])throw Error(JSON.stringify([width,mode,id,effect,info]));
 }
 console.log('28 scenes passed',width);
}
}finally{await browser.close()}
