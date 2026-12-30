(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuickJiraMonth=api;})(typeof window==='undefined'?globalThis:window,()=>{
 function day(items,date,target=480){let regular=0,overtime=0,unknown=0;for(const x of items){if(x.date!==date)continue;const n=Number(x.minutes)||0;if(x.overtimeKnown===false)unknown+=n;else if(x.overtime===true)overtime+=n;else regular+=n;}
 return {date,target,regular,overtime,unknown,complete:target>0&&regular>=target&&!unknown,count:items.filter(x=>x.date===date).length};}
 function index(items,target){const map=new Map();for(const x of items){if(!map.has(x.date))map.set(x.date,[]);map.get(x.date).push(x);}return new Map([...map].map(([date,rows])=>[date,day(rows,date,target(date))]));}
 return {day,index};
});
