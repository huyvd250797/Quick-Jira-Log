(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SubtaskRecents=factory();})(typeof window!=='undefined'?window:globalThis,()=>{
 const valid=x=>x&&/^[A-Z][A-Z0-9_]*-\d+$/.test(x.key);
 function normalize(data){const old=Array.isArray(data)?data:null;return {recent:(old||data?.recent||[]).filter(valid).slice(0,10),pins:(old?old.filter(x=>x.pinned):data?.pins||[]).filter(valid)};}
 const remember=(data,item)=>({...data,recent:[item,...data.recent.filter(x=>x.key!==item.key)].slice(0,10)});
 const remove=(data,key)=>({...data,recent:data.recent.filter(x=>x.key!==key)});
 const toggle=(data,item)=>({...data,pins:data.pins.some(x=>x.key===item.key)?data.pins.filter(x=>x.key!==item.key):[item,...data.pins]});
 return {normalize,remember,remove,toggle};
});
