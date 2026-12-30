'use strict';
const {parseJiraStartedAtWorkTimezone,minuteToHHMM}=require('./scheduler');
const {enrichHistory}=require('./worklogpro');
async function read(from,to,author,session){
 try{
  const data=await require('./stats-timesheet').page({from,to,author,project:'',all:false,calendar:true},session);
  if(!data.supported)return null;
  const items=data.issues.flatMap(issue=>issue.worklogs.items.map(w=>{
   const parsed=parseJiraStartedAtWorkTimezone(w.start),minutes=Math.ceil(w.seconds/60);
   return {id:w.id,key:issue.key,project:issue.project,summary:issue.summary,issueType:issue.issueType,issueTypeId:issue.issueTypeId,isSubtask:issue.isSubtask,date:w.date,start:minuteToHHMM(parsed.minute),end:minuteToHHMM(parsed.minute+minutes),minutes,timeSpentSeconds:w.seconds,started:w.start,description:w.description,overtime:w.overtime,overtimeKnown:w.overtimeKnown,overtimeSource:w.overtimeKnown?'worklogpro-timesheet':''};
  }));
  const unknown=items.filter(x=>!x.overtimeKnown);if(unknown.length)await enrichHistory(unknown,session);
  return {ok:true,date:from,endDate:to,items,skipped:[],truncated:false,source:'worklogpro-timesheet',sourceDetails:items.some(x=>!x.overtimeKnown)?{overtimeUnavailable:items.filter(x=>!x.overtimeKnown).length}:{}};
 }catch(e){if(e.status===401)throw e;return null;}
}
module.exports={read};
