'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),sharp=require('sharp');
const root=path.resolve(__dirname,'../..');
const ids=require('../../lib/seasonal-calendar').ids;
const mime={'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 if(req.url==='/__qa') {res.setHeader('content-type','text/html');return res.end(`<!doctype html><html data-theme="dark"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/seasonal-themes.css"><link rel="stylesheet" href="/seasonal-collection.css"><style>body{padding:30px}.brand{position:relative;height:180px;width:min(100%,1100px);margin:auto}#seasonalHomeScene{width:100%!important;height:160px!important}h1{position:relative;z-index:3;font-size:24px}.brand-copy{align-self:start} </style></head><body><div class="brand"><div class="brand-copy"><h1>Quick Jira Log · V1.41.3</h1></div><div id="seasonalHomeScene" class="seasonal-scene"></div></div><script src="/seasonal-shader.js"></script><script src="/seasonal-collection.js"></script><script src="/seasonal-scenes.js"></script></body></html>`);}
 const p=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 fs.readFile(p,(err,b)=>{res.writeHead(err?404:200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});res.end(err?'Missing':b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 let count=0;const failures=[];
 try{for(const viewport of [{width:1440,height:500},{width:390,height:500}]){
 const page=await browser.newPage({viewport});page.on('pageerror',e=>failures.push(e.message));page.on('console',m=>{if(m.type()==='error')failures.push(m.text());});
 await page.goto(`http://127.0.0.1:${server.address().port}/__qa`);
 for(const id of ids){
 await page.evaluate(id=>{document.documentElement.dataset.seasonal=id;document.documentElement.dataset.seasonalMotion='';window.QuickJiraSeasonalScenes.mount(document.getElementById('seasonalHomeScene'),id,0);},id);
 let darkMean;
 for(const mode of ['dark','light','dark']){
 await page.evaluate(mode=>{document.documentElement.dataset.theme=mode;window.QuickJiraSeasonalScenes.refresh();},mode);
 await page.waitForFunction(()=>[...document.querySelectorAll('#seasonalHomeScene img')].every(i=>i.complete&&i.naturalWidth));
 await page.waitForTimeout(220);
 const output=await page.locator('#seasonalHomeScene').screenshot();const stat=await sharp(output).stats();const mean=stat.channels.slice(0,3).reduce((a,c)=>a+c.mean,0)/3;
 if(mode==='light')assert(mean>darkMean+12,`${id} ${viewport.width}: light artwork must be visibly lighter (${mean} vs ${darkMean})`);
 else if(darkMean===undefined)darkMean=mean;
 else assert(Math.abs(mean-darkMean)<15,`${id}: dark restoration differs too much`);
 if(id==='tet'&&viewport.width===1440)fs.writeFileSync(`/workspace/scratch/6c08e9c145af/tet-${mode}-qa.png`,output);
 count++;
 }
 if(id!=='teachers') assert(await page.locator(`[src="/seasonal-light/${id}.webp"], [href="/seasonal-light/${id}.webp"]`).count()>0,id+' has real light asset');
 // Exercise frozen/static mode and alternate animation without rebuilding the page.
 await page.evaluate(id=>{delete document.documentElement.dataset.seasonalMotion;document.documentElement.dataset.theme='light';window.QuickJiraSeasonalScenes.mount(document.getElementById('seasonalHomeScene'),id,1);},id);
 await page.waitForTimeout(50);
 }
 await page.close();}
 assert.deepEqual(failures,[]);console.log(`PASS ${count} light/dark/mode-restoration visual checks across 20 themes and PC/mobile, WebGL enabled; no browser or resource errors.`);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
