const assert=require('node:assert/strict'),C=require('../lib/seasonal-calendar'),{createHandler,validate}=require('../handlers/theme-calendar');
const {isAdmin}=require('../lib/company-calendar');
process.env.APP_PUBLIC_URL='https://fixture.app';
const config=validate({...C.normalize(),fallback:'default'});
assert.equal(config.applyShared,true);
assert.equal(validate({...config,applyShared:false}).applyShared,false);
assert.throws(()=>validate({...config,applyShared:'false'}));
assert.equal(C.normalize({...C.normalize(),fallback:'plain'}).fallback,'plain');
let stored={config:null,revision:0},owner='HuyVD',fresh='HuyVD',writes=0;
const handler=createHandler({getSession:()=>({me:{name:owner}}),getMyself:async()=>({name:fresh}),config:()=>({}),repository:()=>({rpc:async(name,args)=>{
 if(name.endsWith('save')){writes++;if(args.p_revision!==stored.revision)throw Error('CALENDAR_CONFLICT');stored={config:args.p_config,revision:stored.revision+1};}
 return stored;
}})});
const call=async(method,body)=>{let status=200,out;await handler({method,headers:{origin:'https://fixture.app'},body},{setHeader(){},get statusCode(){return status},set statusCode(v){status=v},end(v){out=JSON.parse(v)}});return {status,out};};
(async()=>{
assert(isAdmin('huyvd'));assert(!isAdmin('other',{APP_ADMIN_JIRA_USERS:'other'}));
let r=await call('GET');assert(r.out.canEdit);
r=await call('POST',{revision:0,config});assert.equal(r.status,200);assert.equal(stored.revision,1);
r=await call('POST',{revision:0,config});assert.equal(r.status,409);
owner='other';r=await call('GET');assert(!r.out.canEdit);
const before=writes;r=await call('POST',{revision:1,config});assert.equal(r.status,403);assert.equal(writes,before);
owner='HuyVD';fresh='other';assert.equal((await call('POST',{revision:1,config})).status,403);
fresh='HuyVD';const bad=structuredClone(config);bad.rules.tet.schedule={repeat:false,start:'2026-12-30',end:'2026-12-30',startTime:'18:00',endTime:'10:00'};assert.throws(()=>validate(bad));
const prefs=C.normalize();for(const r of Object.values(prefs.rules))r.enabled=false;
prefs.rules.vacation={enabled:true,schedule:{repeat:false,start:'2026-12-30',end:'2027-01-03',startTime:'10:00',endTime:'11:00'}};
assert.equal(C.activeTheme(prefs,'2026-12-30','09:59'),'');assert.equal(C.activeTheme(prefs,'2026-12-30','10:00'),'vacation');
assert.equal(C.activeTheme(prefs,'2027-01-03','11:00'),'vacation');assert.equal(C.activeTheme(prefs,'2027-01-03','11:01'),'');
console.log('Shared themes API strict HuyVD, identity recheck, conflict/invalid schedule and inclusive Vietnam time bounds passed');
const {PGlite}=require('@electric-sql/pglite');const db=new PGlite();
await db.exec('create role anon;create role authenticated;create role service_role;');
const sql=require('fs').readFileSync(require('path').join(__dirname,'../migrations/010_shared_theme_calendar.sql'),'utf8');
await db.exec(sql);await db.exec(sql);
let d=await db.query('select public.qjl_theme_calendar_save($1::jsonb,$2,0) as data',[JSON.stringify(config),'HuyVD']);assert.equal(d.rows[0].data.revision,1);
await assert.rejects(()=>db.query('select public.qjl_theme_calendar_save($1::jsonb,$2,1)',[JSON.stringify(config),'other']));
await assert.rejects(()=>db.query('select public.qjl_theme_calendar_save($1::jsonb,$2,0)',[JSON.stringify(config),'HuyVD']));
await db.exec('set role anon');await assert.rejects(()=>db.query('select public.qjl_theme_calendar_read()'));await db.close();
console.log('Migration SQL rerun/CAS, actor check, anon execute denial passed');
})().catch(e=>{console.error(e);process.exitCode=1});
