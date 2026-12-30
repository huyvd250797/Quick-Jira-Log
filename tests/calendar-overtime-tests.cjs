const assert=require('node:assert/strict'),stats=require('../lib/stats-overtime');
(async()=>{
 let ids;stats.readStatsOvertime=async values=>{ids=values;return {items:[{id:'1',overtime:true,overtimeKnown:true,overtimeSource:'fixture'},{id:'2',overtime:false,overtimeKnown:false}]};};
 const rows=[{id:'1',overtimeKnown:false},{id:'1',overtimeKnown:false},{id:'2',overtimeKnown:false},{id:'3',overtimeKnown:true,overtime:false}];
 const result=await require('../lib/calendar-overtime').enrich(rows,{});
 assert.deepEqual(ids,['1','2']);assert(rows[0].overtime&&rows[1].overtime);assert(!rows[2].overtimeKnown);assert.equal(rows[3].overtime,false);assert.equal(result.unavailable,1);
 console.log('Calendar OT adapter: unique IDs only, known classifications preserved, unknown remains unknown, shared report reader passed.');
})().catch(e=>{console.error(e);process.exit(1)});
