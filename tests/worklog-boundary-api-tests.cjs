'use strict';
const assert=require('node:assert/strict'),http=require('node:http');
const jira=require('../lib/jira'),guard=require('../lib/worklog-guard'),cache=require('../lib/app-cache');
process.env.APP_SESSION_SECRET='boundary-fixture-only-at-least32-characters';
delete process.env.KV_REST_API_URL;delete process.env.UPSTASH_REDIS_REST_URL;
let writes=0,deletes=0,transitions=0,reads=0,release,hold=false,busy=false;
const issue=key=>({key,fields:{project:{key:'FIX'},summary:'Fixture',issuetype:{subtask:true},status:{name:'In Progress'}}});
jira.getIssue=async key=>issue(key);jira.getIssuesByKeys=async keys=>keys.map(issue);
jira.createWorklog=async()=>{writes++;if(hold)await new Promise(r=>release=r);return {id:String(writes)}};
jira.deleteWorklog=async()=>{deletes++;return true;};
jira.transitionIssueToDone=async()=>{transitions++;return {ok:true}};
guard.loadOccupiedRangesStable=async()=>{reads++;return {occupied:busy?[{start:480,end:1020}]:[],issueKeys:['FIX-1'],checkedWorklogs:0,sources:[]}};
cache.invalidateWorklogCaches=async()=>{};
const api=require('../api'),{createSessionCookie}=require('../lib/session');
const cookies=['one','two'].map(username=>createSessionCookie({mode:'basic',username,password:'fixture',me:{name:username}}).split(';')[0]);
const server=http.createServer((req,res)=>{req.headers['x-forwarded-proto']='http';api(req,res).catch(e=>{res.statusCode=500;res.end(e.message)})});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const post=async(action,body,cookie=cookies[0])=>{const response=await fetch(origin+'/api?action='+action,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:response.status,data:await response.json()}};
for(const action of ['worklog','bulk-worklog']){
 writes=deletes=transitions=reads=0;
 const item={key:'FIX-1',project:'FIX',description:'Fixture',timeSpent:'1h'};
 const body={date:'2026-12-23',requestId:'boundary-'+action+'-0001',...(action==='worklog'?item:{items:[item]})};
 const prep=await post(action,{...body,operationPhase:'prepare'});assert.equal(prep.status,200,JSON.stringify(prep));assert(prep.data.prepared);assert.equal(writes,0);assert.equal(transitions,0);
 const bad=await post(action,{...body,operationPhase:'commit',preparationToken:prep.data.preparationToken+'x'});assert.equal(bad.status,409);assert.equal(writes,0);
 const other=await post(action,{...body,operationPhase:'commit',preparationToken:prep.data.preparationToken},cookies[1]);assert.equal(other.status,409);assert.equal(writes,0);
 const changed=await post(action,{...body,date:'2026-12-24',operationPhase:'commit',preparationToken:prep.data.preparationToken});assert.equal(changed.status,409);
 hold=true;release=null;
 const saving=post(action,{...body,operationPhase:'commit',preparationToken:prep.data.preparationToken});
 const deadline=Date.now()+3000;while(!release){assert(Date.now()<deadline);await new Promise(r=>setTimeout(r,5))}
 await post('operation-cancel',{requestId:body.requestId});release();hold=false;
 const result=await saving;assert.equal(result.status,200,JSON.stringify(result));assert.equal(writes,1);assert.equal(deletes,0);assert.equal(transitions,1);assert.equal(reads,1,'Immediate commit reuses validated preparation');
 const replay=await post(action,{...body,operationPhase:'commit',preparationToken:prep.data.preparationToken});assert.equal(replay.status,200);assert.equal(writes,1);
}
const item={key:'FIX-1',project:'FIX',description:'Fixture',timeSpent:'1h'},body={...item,date:'2026-12-23',requestId:'boundary-stale-001'};
const prep=await post('worklog',{...body,operationPhase:'prepare'});
await new Promise(r=>setTimeout(r,2100));busy=true;const count=writes;
const conflict=await post('worklog',{...body,operationPhase:'commit',preparationToken:prep.data.preparationToken});assert.equal(conflict.status,409);assert.equal(writes,count);
console.log('Boundary API: prepare has zero writes/transitions; altered/foreign receipts rejected; late cancel ignored after commit; plan reuse, replay and stale-plan occupancy checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{release?.();server.close()});
