'use strict';
const { mapWithConcurrency } = require('./async');

// Fresh request-local reads only. Search may embed a capped or hidden worklog
// field, so use it only with explicit pagination and a complete valid record set.
function completeWorklogs(field) {
  if (!field || !Array.isArray(field.worklogs) || field.startAt !== 0 || !Number.isInteger(field.total) || field.total < 0 || field.total !== field.worklogs.length) return null;
  const ids = new Set();
  for (const w of field.worklogs) {
    if (!w || !w.id || ids.has(String(w.id)) || !Number.isFinite(Date.parse(w.started)) || !Number.isFinite(w.timeSpentSeconds) || w.timeSpentSeconds <= 0 || !(w.author?.key || w.author?.name || w.author?.accountId)) return null;
    ids.add(String(w.id));
  }
  return field.worklogs;
}
async function readBatch(keys, session) {
  const jira = require('./jira'), result = new Map();
  const batches = [];
  for (let i=0;i<keys.length;i+=50) batches.push(keys.slice(i,i+50));
  await mapWithConcurrency(batches,3,async batch=>{
    try {
      const issues=await jira.getIssuesByKeys(batch,session,{fields:['key','worklog']});
      for(const issue of issues){
        const key=String(issue?.key||'').toUpperCase();
        if(!batch.includes(key))continue;
        const logs=completeWorklogs(issue.fields?.worklog);
        if(logs!==null)result.set(key,logs);
      }
    } catch(error) { if(error.status===401||error.code==='OPERATION_CANCELLED')throw error; }
  });
  return result;
}
module.exports={completeWorklogs,readBatch};
