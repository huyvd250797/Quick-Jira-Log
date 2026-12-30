'use strict';
function calendarConfig(env=process.env){
 const dbUrl=env.SUPABASE_URL||'',dbKey=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY||'';
 if(!dbKey||!/^https:\/\/[^/]+\/?$/.test(dbUrl))throw Error('CALENDAR_UNAVAILABLE');
 return {dbUrl:dbUrl.replace(/\/$/,''),dbKey};
}
function isAdmin(user){return String(user||'').trim().toLowerCase()==='huyvd';}
module.exports={calendarConfig,isAdmin};
