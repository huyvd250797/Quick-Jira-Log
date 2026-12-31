(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuickJiraCalendarSources=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const preferred=new Map();
 async function read(key,fetchSource,{signal,force=false}={}){
  const old=preferred.get(key),choice=!force&&old&&Date.now()-old.at<300000?old.source:null;
  return new Promise((resolve,reject)=>{
   const controllers=[new AbortController(),new AbortController()],order=choice?[choice,choice==='legacy'?'timesheet':'legacy']:['legacy','timesheet'];
   let settled=false,left=2,timer;const errors=[],started=new Set();
   const finish=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);};
   const cancel=()=>{if(settled)return;settled=true;finish();controllers.forEach(c=>c.abort());const e=Error('Đã ngưng tải lịch.');e.name='AbortError';reject(e);};
   function launch(i){if(settled||started.has(i))return;started.add(i);const source=order[i];Promise.resolve().then(()=>fetchSource(source,controllers[i].signal)).then(data=>{
    if(settled)return;settled=true;finish();controllers[1-i].abort();preferred.set(key,{source,at:Date.now()});if(preferred.size>40)preferred.delete(preferred.keys().next().value);resolve(data);
   },e=>{if(settled)return;errors.push(e);if(--left===0){settled=true;finish();preferred.delete(key);reject(errors.find(e=>[401,403].includes(e.status))||errors.find(e=>e.status!==409)||errors[0]);}else launch(1-i);});}
   if(signal?.aborted){cancel();return;}signal?.addEventListener('abort',cancel,{once:true});
   launch(0);if(choice)timer=setTimeout(()=>launch(1),250);else launch(1);
  });
 }
 return {read,clear:()=>preferred.clear()};
});
