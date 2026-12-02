'use strict';
function calendarConfig(env=process.env){
 const dbUrl=env.SUPABASE_URL||'',dbKey=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY||'';
 if(!dbKey||!/^https:\/\/[^/]+\/?$/.test(dbUrl))throw Error('CALENDAR_UNAVAILABLE');
 return {dbUrl:dbUrl.replace(/\/$/,''),dbKey};
}
function isAdmin(user,env=process.env){return (env.APP_ADMIN_JIRA_USERS||'HuyVD').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).includes(String(user||'').trim().toLowerCase());}
module.exports={calendarConfig,isAdmin};
