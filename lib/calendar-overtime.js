'use strict';
// Reuse the established bounded report reader, without changing mutation readback.
async function enrich(items,auth){
 const unique=[...new Set(items.filter(x=>x.overtimeKnown!==true).map(x=>String(x.id)))];
 if(!unique.length)return {unavailable:0};
 const result=await require('./stats-overtime').readStatsOvertime(unique,auth);
 const byId=new Map(result.items.map(x=>[String(x.id),x]));
 for(const item of items){if(item.overtimeKnown===true)continue;const x=byId.get(String(item.id));item.overtime=x?.overtime===true;item.overtimeKnown=x?.overtimeKnown===true;item.overtimeSource=x?.overtimeSource||'';}
 return {unavailable:items.filter(x=>!x.overtimeKnown).length};
}
module.exports={enrich};
