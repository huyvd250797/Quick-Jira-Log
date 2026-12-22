'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const policy=require('../lib/dashboard-seasonal');
const calendar=require('../lib/seasonal-calendar');
const root=path.resolve(__dirname,'..');
const dashboard={closest:s=>s==='#seasonalHomeScene'?{}:null};
const tool={closest:()=>null};
assert.equal(new Set([...policy.gentle,...policy.night,...policy.daylight,'teachers']).size,26);
assert.deepEqual(policy.night,[]);assert.deepEqual(policy.gentle,['halloween','moon','lantern','vulan','newyear','birthday','qixi','programmer','eve']);
for(const id of calendar.ids) for(const mode of ['light','dark']) {
 assert.equal(policy.mode(tool,id,mode),mode,'Splash, tool preview and other screens keep selected mode');
 assert.equal(policy.mode(dashboard,id,mode),policy.isNight(id)?'dark':mode);
 assert.equal(policy.usesLight(dashboard,id,mode),policy.hasLight(id)&&mode==='light');
 assert.equal(policy.usesLight(tool,id,mode),false);
}
const shared=['wealth','valentine','kitchen'];
for(const id of policy.daylight.filter(id=>!shared.includes(id)))assert(fs.statSync(path.join(root,'dashboard-light',id+'.webp')).size>10000);
const ctx={window:{QuickJiraDashboardSeasonal:policy}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root,'seasonal-collection.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(root,'seasonal-scenes.js'),'utf8'),ctx);
for(const id of calendar.ids){
 const scene=ctx.window.QuickJiraSeasonalScenes.scene(id,0);
 assert.equal(scene.includes('/dashboard-light/'+id+'.webp'),policy.hasLight(id)&&!shared.includes(id));
 if(policy.isNight(id))assert(!scene.includes('/dashboard-light/'));
}
// Verify actual JS renderer routes uniforms and loads textures by canvas scope.
for(const scope of ['dashboard','splash','preview'])for(const id of ['vacation','april','moon','birthday','halloween','womensday','family','hungking','vietwomen','national']){
 const values={},images=[];
 const noop=()=>{};
 const gl=new Proxy({createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),createTexture:()=>({}),isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_p,name)=>name,
 uniform1f:(loc,value)=>{values[loc]=value;},getExtension:()=>null}, {get:(o,k)=> k in o?o[k]:k===k.toUpperCase()?1:noop});
 const canvas={closest:s=>s==='#seasonalHomeScene'&&scope==='dashboard'?{}:null,classList:{remove:noop},clientWidth:408,clientHeight:136,getContext:()=>gl};
 const image={naturalWidth:1536,naturalHeight:1024};
 const document={documentElement:{dataset:{theme:'light'}}};
 const context={window:{QuickJiraDashboardSeasonal:policy},document,Image:class{constructor(){this.naturalWidth=1536;this.naturalHeight=512;images.push(this);}},Uint8Array,Float32Array};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'seasonal-shader.js'),'utf8'),context);
 const renderer=context.window.QuickJiraSeasonalShader.create(canvas,image,id,0);
 const day=scope==='dashboard'&&policy.hasLight(id)&&id!=='national';
 assert.equal(images.length,day?1:0,scope+' '+id+' must not load light textures elsewhere');
 if(day){assert.equal(renderer.draw(0),false,'No stale dark frame while light texture is loading');images[0].onload();}
 renderer.resize(408,136);assert(renderer.draw(0));
 assert.equal(values.lightMode,scope==='dashboard'&&policy.isNight(id)?0:1,scope+' '+id+' effective mode');
 assert.equal(values.dashboardLight,day?1:0,scope+' '+id+' texture');
 document.documentElement.dataset.theme='dark';renderer.draw(0.8);assert.equal(values.lightMode,0);assert.equal(values.dashboardLight,0);
 document.documentElement.dataset.theme='light';renderer.draw(1.6);assert.equal(values.dashboardLight,day?1:0);
 renderer.dispose();
}
console.log('PASS: 26-theme classification; dashboard vs splash/preview isolation; 30 renderer scope cases; delayed texture load; light-dark-light restoration; original night assets.');
