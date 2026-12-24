const assert=require('node:assert/strict'),ui=require('../lib/ui-tools'),S=require('../lib/worklog-summary');
for(const year of [2024,2026,2028]){
const range=ui.yearRange(year+'-02-28'),days=S.chunks(range,1),chunks=S.chunks(range,31);
assert.equal(days.length,year%4===0?366:365);
assert.equal(chunks[0].start,year+'-01-01');assert.equal(chunks.at(-1).end,year+'-12-31');
assert.equal(chunks.length,12);
for(let i=1;i<chunks.length;i++)assert.equal(ui.shiftDate(chunks[i-1].end,1),chunks[i].start);
assert.equal(ui.shiftMonth(year+'-02-28',12),(year+1)+'-02-28');
const item=(id,date,project='A')=>({id,key:project+'-'+id,date,project,minutes:60,timeSpentSeconds:3600,overtimeKnown:true,overtime:false});
const data=S.aggregate([item('1',year+'-01-01'),item('2',year+'-12-31'),item('3',(year-1)+'-12-31'),item('4',(year+1)+'-01-01')],range);
assert.equal(data.total,7200);assert.equal(data.items.length,2);
}
assert.equal(ui.shiftMonth('2028-02-29',12),'2029-02-28');
console.log('Annual ranges, leap days, chunk coverage and boundary totals passed');
