const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),server=http.createServer((req,res)=>{
const u=new URL(req.url,'http://localhost');
if(u.pathname==='/api'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,authenticated:false,items:[],issues:[],schemaVersion:1,revision:0,overrides:[]}))}
let file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
fs.readFile(file,(e,b)=>{res.setHeader('Content-Type',file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(e?'':b)})
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.QJL_CHROMIUM_PATH,args:['--no-sandbox']});
for(const width of [1440,390]){const page=await b.newPage({viewport:{width,height:900}});await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof confirmLogAction==='function');
const result=await page.evaluate(async()=>{
// Synchronous acceptance must survive rapid clicks and Escape/cancel.
let resolutions=0,answer;confirmLogAction({}).then(v=>{resolutions++;answer=v});
let button=document.getElementById('confirmLogBtn');button.click();button.click();document.getElementById('cancelLogConfirmBtn').click();closeLogConfirmation(false);
if(!button.disabled||button.textContent!=='Đang logwork…'||button.getAttribute('aria-busy')!=='true')throw Error('No immediate feedback');
await new Promise(r=>setTimeout(r,160));if(resolutions!==1||answer!==true)throw Error('Duplicate/cancel acceptance');
confirmLogAction({});if(button.disabled||button.hasAttribute('aria-busy'))throw Error('Retry not reset');closeLogConfirmation(false);
const ids=Object.keys(QuickJiraSeasonal.themes||{});
const themes=[...new Set([...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.selectorText?.match(/data-seasonal=["']?([\w]+)["']?\]/)?.[1]).filter(Boolean)}catch{return []}}))];
const samples=['projectStatsDialog','subtaskQuickDialog','subtaskPathDialog','settingsOverlay','logConfirmOverlay','plannerOverlay','historyOverlay'];
for(const mode of ['light','dark'])for(const theme of themes){
document.documentElement.dataset.theme=mode;document.documentElement.dataset.seasonal=theme;
const expected=getComputedStyle(document.documentElement).getPropertyValue('--season-card').trim();
for(const id of samples){let el=document.getElementById(id);if(!el)continue;let css=getComputedStyle(el);if(css.getPropertyValue('--card').trim()!==expected)throw Error(theme+'/'+mode+'/'+id+' surface')}
}
document.documentElement.dataset.theme='dark';document.documentElement.dataset.seasonal='tet';
document.getElementById('projectStatsDialog').showModal();
return themes.length;});assert(result>=26);await page.screenshot({path:path.resolve(root,'../theme-'+width+'.png')});console.log(width+'px passed acceptance guard, '+result+' themes × 2 modes');await page.close()}
await b.close();server.close();})().catch(e=>{console.error(e);process.exit(1)});
