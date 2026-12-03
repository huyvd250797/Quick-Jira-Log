(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./work-holidays'):root.QuickJiraWorkHolidays,typeof module==='object'&&module.exports?require('./ui-tools'):root.QuickJiraUi);if(typeof module==='object'&&module.exports)module.exports=api;else root.QuickJiraDashboardProgress=api;})(typeof globalThis!=='undefined'?globalThis:this,(H,UI)=>{
 'use strict';
 function days(range){const out=[];for(let d=range.start;d<=range.end;d=UI.shiftDate(d,1))out.push(d);return out;}
 function ranges(date){const week=UI.weekRange(date),month=UI.monthRange(date);return {day:{start:date,end:date},week,month};}
 // Week is read first; month reads only the dates outside that week (each <=31 days).
 function monthParts(date){const {week,month}=ranges(date),out=[];if(month.start<week.start)out.push({start:month.start,end:UI.shiftDate(week.start,-1)});if(month.end>week.end)out.push({start:UI.shiftDate(week.end,1),end:month.end});return out;}
 function period(items,range,{complete=true}={}){
  const dates=days(range),working=dates.filter(d=>H.isWorkingDay(d)),allowed=new Set(dates.length===1?dates:working),seen=new Set();let minutes=0,unknown=false;
  for(const item of items||[]){if(!allowed.has(item.date))continue;const id=item.id?String(item.key||'')+'|'+item.id:null;if(id&&seen.has(id))continue;if(id)seen.add(id);
   const value=Number(item.timeSpentSeconds!==undefined?Number(item.timeSpentSeconds)/60:item.minutes);if(!Number.isFinite(value)||value<=0)continue;
   if(item.overtimeKnown!==true||typeof item.overtime!=='boolean'){unknown=true;continue;}if(!item.overtime)minutes+=value;
  }
  const target=working.length*480,remaining=Math.max(0,target-minutes),partial=!complete||unknown;
  const holidayDays=dates.filter(d=>{const weekday=new Date(d+'T12:00:00Z').getUTCDay();return weekday!==0&&weekday!==6&&!H.isWorkingDay(d);}).length;
  return {minutes,target,remaining,workingDays:working.length,holidayDays,partial,percent:target?Math.min(100,minutes/target*100):0,status:partial?'partial':!target?'rest':remaining<=1e-8?'complete':'incomplete'};
 }
 return {ranges,monthParts,period};
});
