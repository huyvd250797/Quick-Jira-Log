'use strict';
// Public, read-only UTC clock; no Jira request, session or user data.
module.exports = async function clock(req,res) {
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store, max-age=0');
  if(req.method!=='GET') {res.statusCode=405;res.setHeader('Allow','GET');return res.end(JSON.stringify({ok:false,error:'METHOD_NOT_ALLOWED'}));}
  res.statusCode=200;
  return res.end(JSON.stringify({ok:true,nowMs:Date.now()}));
};
