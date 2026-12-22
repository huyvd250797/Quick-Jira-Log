'use strict';
(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.QuickJiraDashboardSeasonal=factory();
})(typeof window!=='undefined'?window:globalThis,function(){
  const night=Object.freeze([]);
  const gentle=Object.freeze(['halloween','moon','lantern','vulan','newyear','birthday','qixi','programmer','eve']);
  const daylight=Object.freeze(['tet','vacation','april','children','school','womensday','hungking','doanngo','family','national','vietwomen','culture','wealth','valentine','kitchen','christmas']);
  const isNight=id=>night.includes(id);
  const hasLight=id=>daylight.includes(id);
  const isDashboard=node=>!!node?.closest?.('#seasonalHomeScene');
  const mode=(node,id,selected)=>isDashboard(node)&&isNight(id)?'dark':selected;
  const usesLight=(node,id,selected)=>isDashboard(node)&&hasLight(id)&&selected==='light';
  return Object.freeze({night,gentle,daylight,isNight,hasLight,isDashboard,mode,usesLight});
});
