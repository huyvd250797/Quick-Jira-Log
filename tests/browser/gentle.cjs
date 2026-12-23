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
let user = { username: 'boss-a', displayName: 'Boss A' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api') {
    res.setHeader('Content-Type', 'application/json');
    const action = url.searchParams.get('action');
    return res.end(JSON.stringify({
      ok: true, authenticated: !!user, user,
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

async function start() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({headless: true, executablePath: process.env.QJL_CHROMIUM_PATH,
    args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    for (const viewport of [{width: 1440, height: 900}, {width: 390, height: 844}]) {
      const context = await browser.newContext({viewport, deviceScaleFactor: viewport.width===390?3:2, serviceWorkers: 'block'});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message) && console.error(error.message));
      await page.clock.setFixedTime(new Date('2026-12-19T17:00:20Z'));
      page.setDefaultTimeout(6000);await page.goto(url);
      await page.waitForFunction(() => document.documentElement.dataset.seasonal === 'christmas'
        && !document.body.classList.contains('booting'));
      await page.evaluate(() => applyTheme('light'));
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
      assert.equal(await page.locator('#themeBtn').isEnabled(), true);
      await page.locator('#themeBtn').click();
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
      await page.locator('#themeBtn').click();
      await open(page);
      for(const id of [...require('../../lib/dashboard-seasonal').gentle,'christmas']){
        console.log(viewport.width,id);
        await page.selectOption('#seasonalTheme',id);
        await page.click('#seasonalShowPreviewBtn');
        await page.waitForFunction(() => QuickJiraSeasonalThemes.previewing);
        if(id!=='christmas'){
          await page.waitForFunction(()=>document.querySelector('#seasonalHomeScene video')?.currentTime>.08);
          if(id==='moon'){
            await page.evaluate(()=>{const d=document.createElement('dialog'); d.id='pauseCheck';document.body.append(d);d.showModal()});
            await page.waitForFunction(()=>document.querySelector('#seasonalHomeScene video').paused);
            await page.evaluate(()=>document.getElementById('pauseCheck').close());
            await page.waitForFunction(()=>!document.querySelector('#seasonalHomeScene video').paused);
            console.log(await page.evaluate(async()=>{
              const video=document.querySelector('#seasonalHomeScene video');
              const start=video.getVideoPlaybackQuality(), now=performance.now();
              await new Promise(resolve=>setTimeout(resolve,2000));
              const end=video.getVideoPlaybackQuality();
              return {fps:(end.totalVideoFrames-start.totalVideoFrames-end.droppedVideoFrames+start.droppedVideoFrames)*1000/(performance.now()-now),dropped:end.droppedVideoFrames-start.droppedVideoFrames};
            }));
            await page.emulateMedia({reducedMotion:'reduce'});
            await page.waitForFunction(()=>document.querySelector('#seasonalHomeScene video').paused);
            await page.emulateMedia({reducedMotion:'no-preference'});
            await page.waitForFunction(()=>!document.querySelector('#seasonalHomeScene video').paused);
          }
        }
        for(const mode of ['light','dark','light','dark']){
          await page.evaluate(m=>{
            const h=document.getElementById('seasonalHomeScene');
            window.gentleVideoBefore=h.querySelector('video');
            applyTheme(m);
          },mode);
          if(id!=='christmas')assert(await page.evaluate(()=>window.gentleVideoBefore===document.querySelector('#seasonalHomeScene video')),'Switching mode must keep the same playing video');
          await page.waitForFunction(({id,mode})=>{
            let h=document.querySelector('#seasonalHomeScene');
            if(id==='christmas')return h.querySelector('.collection-backdrop-'+mode)?.naturalWidth>1500;
            return h.classList.contains('gentle-banner') && h.querySelector('video')?.videoWidth===1536 && h.querySelector('video')?.videoHeight===536 && h.querySelector('video')?.currentTime>.04;
          },{id,mode});
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&!document.documentElement.hasAttribute('data-dashboard-night')));
          await page.waitForTimeout(350);
          if(mode==='dark')assert(await page.evaluate(()=>{
            const color=getComputedStyle(document.querySelector('.hours-card')).backgroundColor;
            return color.match(/[0-9.]+/g).slice(0,3).every(x=>Number(x)<110);
          }),'Dark mode cards must use the dark theme surface');
          if(process.env.QJL_CAPTURE)await page.screenshot({path:'/tmp/qa-'+viewport.width+id+mode+'.png'});
        }
        await page.keyboard.press('Escape');
        await page.waitForSelector('#seasonalDialog');
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
  }finally{await browser.close();server.close()}
}
start().catch(err=>{console.error(err);process.exit(1)});
