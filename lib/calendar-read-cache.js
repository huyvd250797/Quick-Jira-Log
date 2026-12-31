'use strict';
const {authIdentity}=require('./jira-read-scope');
const entries=new Map(),epochs=new Map();
function invalidate(auth){const id=authIdentity(auth);epochs.set(id,(epochs.get(id)||0)+1);for(const [key,value]of entries)if(value.owner===id)entries.delete(key);if(epochs.size>256)epochs.delete(epochs.keys().next().value);}
async function read(key,auth,{revision='',force=false}={}){
 const owner=authIdentity(auth),epoch=epochs.get(owner)||0,id=owner+'|'+epoch+'|'+String(revision)+'|'+key,old=entries.get(id);
 if(!force&&old&&Date.now()-old.at<30000){if(old.promise)return structuredClone(await old.promise);if(old.data)return structuredClone(old.data);}
 const entry={owner,at:Date.now()};entry.promise=require('./jira').getIssueWorklogs(key,auth,{strict:true});entries.set(id,entry);if(entries.size>64)entries.delete(entries.keys().next().value);
 try{const data=await entry.promise;if(entries.get(id)===entry&&(epochs.get(owner)||0)===epoch){if(data.length<=10000&&Buffer.byteLength(JSON.stringify(data))<=2*1024*1024){entry.bytes=Buffer.byteLength(JSON.stringify(data));entry.data=structuredClone(data);entry.promise=null;entry.at=Date.now();while([...entries.values()].reduce((n,x)=>n+(x.bytes||0),0)>16*1024*1024)entries.delete(entries.keys().next().value);}else entries.delete(id);}return data;}
 catch(e){if(entries.get(id)===entry)entries.delete(id);throw e;}
}
module.exports={read,invalidate};
