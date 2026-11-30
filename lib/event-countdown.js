'use strict';
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./seasonal-calendar'),require('./work-holidays'));
 else root.QuickJiraEventCountdown=factory(root.QuickJiraSeasonal,root.QuickJiraWorkHolidays);
})(typeof globalThis!=='undefined'?globalThis:this,function(calendar,holidays){
 const DAY=86400000;
 function atMidnight(date){return Date.parse(date+'T00:00:00+07:00');}
 function eventsForYear(year,preferences){
  if(!Number.isInteger(year)||year<1900||year>2199)return [];
  const result=[];
  for(const id of calendar.ids){
   const date=calendar.eventDate(id,year);
   if(date)result.push({id,name:calendar.themes[id].name,date,at:atMidnight(date)});
  }
  for(const holiday of holidays.list(year)){
   if(!result.some(event=>event.date===holiday.date))result.push({id:'holiday-'+holiday.date,name:holiday.name,date:holiday.date,at:atMidnight(holiday.date)});
  }
  // Birthday/vacation have no inherent date. A saved schedule makes them real events.
  for(const id of ['birthday','vacation']){
   const rule=preferences?.rules?.[id],schedule=rule?.schedule;
   if(!schedule||rule.enabled===false||!calendar.validSchedule(schedule))continue;
   const date=schedule.repeat?year+'-'+schedule.start:schedule.start;
   if(Number(date.slice(0,4))!==year)continue;
   const at=atMidnight(date);
   if(!Number.isFinite(at)||calendar.today(at)!==date)continue; // Skip e.g. 29/2 in a non-leap year.
   result.push({id,name:calendar.themes[id].name,date,at});
  }
  return result.sort((a,b)=>a.at-b.at||a.name.localeCompare(b.name,'vi'));
 }
 function nearest(now,preferences){
  if(!Number.isFinite(now))return null;
  const today=calendar.today(now),year=Number(today.slice(0,4));
  const candidates=[...eventsForYear(year,preferences),...eventsForYear(year+1,preferences)].filter(event=>event.date>=today);
  const first=candidates[0];if(!first)return null;
  return {...first,names:candidates.filter(event=>event.at===first.at).map(event=>event.name),isToday:first.date===today};
 }
 function splitRemaining(target,now){
  const total=Math.max(0,Math.ceil((target-now)/1000));
  return {days:Math.floor(total/86400),hours:Math.floor(total%86400/3600),minutes:Math.floor(total%3600/60),seconds:total%60};
 }
 function createClock({wallNow=()=>Date.now(),monoNow=()=>performance.now()}={}){
  let epoch=null,mark=0;
  return {
   now(){return epoch===null?wallNow():epoch+Math.max(0,monoNow()-mark);},
   accept(serverMs,started,received=monoNow()){
    if(!Number.isFinite(serverMs)||serverMs<Date.UTC(2020,0,1)||serverMs>Date.UTC(2200,0,1)||received<started||received-started>10000)return false;
    epoch=serverMs+(received-started)/2;mark=received;return true;
   },
   get synced(){return epoch!==null;}
  };
 }
 return {atMidnight,eventsForYear,nearest,splitRemaining,createClock};
});
