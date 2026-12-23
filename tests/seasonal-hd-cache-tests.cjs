'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const callbacks={};
const context={self:{location:{origin:'https://example.test'},addEventListener:(type,fn)=>callbacks[type]=fn},importScripts:()=>{},URL,
 fetch:()=>Promise.reject(new Error('offline')),caches:{match:async req=>({cached:req.url||req})}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8'),context);
(async()=>{
 const poster={url:'https://example.test/seasonal-motion/gentle/moon.webp?v=1.50.10',method:'GET'};
 let response;
 callbacks.fetch({request:poster,respondWith:p=>response=p});
 assert.deepEqual(await response,{cached:poster.url});
 let touched=false;
 callbacks.fetch({request:{url:'https://example.test/seasonal-motion/gentle/moon.mp4?v=1.50.10',method:'GET'},respondWith:()=>touched=true});
 assert.equal(touched,false,'Video range requests remain native');
 console.log('HD cache: exact revision poster fallback offline and native video delivery passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
