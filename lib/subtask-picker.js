'use strict';
const {jiraFetch,JiraError}=require('./jira');
const {quoteJql}=require('./calendar-users');
const {publicIssue}=require('./jira-search');
const KEY=/^[A-Z][A-Z0-9_]*-\d+$/;
async function read(path,auth,options={}){const r=await jiraFetch(path,{timeoutMs:15000,...options},auth);if(!r.response.ok)throw new JiraError(r.response.status===401?'Phiên Jira đã hết hạn.':'Không đọc được dữ liệu Jira.',r.response.status);return r.data;}
function filterClause(query){const clauses=[];for(const field of ['project','type','reporter','assignee']){const value=String(query[field]||'').trim();if(!value)continue;if(value.length>255||/[\x00-\x1f\x7f]/.test(value)||field==='project'&&!/^[A-Z][A-Z0-9_]*$/i.test(value)||field==='type'&&!/^\d+$/.test(value))throw new JiraError('Bộ lọc không hợp lệ.',400);clauses.push(`${field==='type'?'issuetype':field} = ${quoteJql(field==='project'?value.toUpperCase():value)}`);}return clauses.length?' AND '+clauses.join(' AND '):'';}
function plan(query){
 let term=String(query.q||'').trim();if(term.length>0&&term.length<2||term.length>160||/[\x00-\x1f\x7f]/.test(term))throw new JiraError('Nhập từ 2 đến 160 ký tự.',400);
 try{const u=new URL(term);term=u.pathname.match(/\/browse\/([A-Z][A-Z0-9_]*-\d+)/i)?.[1]||term;}catch{}
 const key=term.toUpperCase().match(/^([A-Z][A-Z0-9_]*)-(\d+)$/),offset=String(query.startAt||'0');if(!/^\d{1,5}$/.test(offset)||Number(offset)>10000)throw new JiraError('Trang không hợp lệ.',400);
 if(key)term=term.toUpperCase();return {term,key:key?{project:key[1],digits:key[2]}:null,startAt:Number(offset)};
}
async function searchRows(jql,startAt,auth){const body={jql,startAt,maxResults:10,fields:['summary','project','issuetype','status','parent']};let data;try{data=await read('/rest/api/2/search',auth,{method:'POST',body});}catch(e){if(![403,404,405].includes(e.status))throw e;data=await read('/rest/api/2/search?'+new URLSearchParams({...body,fields:body.fields.join(',')}),auth);}if(!Array.isArray(data?.issues)||data.issues.length>10)throw new JiraError('Kết quả Jira không hợp lệ.',502);return {issues:data.issues.map(publicIssue).filter(x=>x&&!x.issueType.subtask),hasMore:startAt+data.issues.length<data.total,nextStartAt:startAt+data.issues.length};}
async function suggestions(query,auth){
 const p=plan(query),constraints=filterClause(query),base='issuetype NOT IN subTaskIssueTypes()'+constraints;
 // Exact key reads do not depend on any remembered project selection or search index.
 if(p.key&&p.startAt===0){try{const raw=await read('/rest/api/2/issue/'+encodeURIComponent(p.term)+'?fields=summary,project,issuetype,status,parent',auth),issue=publicIssue(raw);if(!issue)throw new JiraError('Jira trả công việc không hợp lệ.',502);if(issue.issueType.subtask)return {issues:[],hasMore:false,message:'Mã này là Subtask, không thể làm task cha.'};if(p.key.digits.length>=4){if(!constraints)return {issues:[issue],hasMore:false};return searchRows(base+' AND key = '+quoteJql(issue.key)+' ORDER BY key ASC',0,auth);}}catch(e){if(e.status!==404)throw e;}}
 let filter='';
 if(p.key){let projects=[p.key.project];
  // Resolve only project-key prefixes, never guess a project from a task name.
  const all=await read('/rest/api/2/project',auth);if(!Array.isArray(all))throw new JiraError('Danh sách dự án không hợp lệ.',502);
  const matches=all.map(x=>String(x.key||'')).filter(k=>/^[A-Z][A-Z0-9_]*$/.test(k)&&k.startsWith(p.key.project));if(matches.length)projects=matches.slice(0,20);
  const ranges=[];for(const project of projects){for(let n=0;n<=10-p.key.digits.length;n++){const low=Number(p.key.digits)*10**n,high=(Number(p.key.digits)+1)*10**n-1;if(low>2147483647)break;ranges.push(n?`(project = ${quoteJql(project)} AND key >= ${quoteJql(project+'-'+low)} AND key <= ${quoteJql(project+'-'+Math.min(high,2147483647))})`:`key = ${quoteJql(project+'-'+p.key.digits)}`);}}
  filter=ranges.length?' AND ('+ranges.join(' OR ')+')':' AND key = '+quoteJql(p.term);
 }else if(p.term){
  const escaped=p.term.replace(/[+\-&|!(){}\[\]^"~*?:\\/]/g,'\\$&'),phrase=escaped.split(/\s+/).filter(Boolean).map(token=>token+'*').join(' AND ');
  filter=' AND summary ~ '+quoteJql(phrase);
  if(/^[A-Z][A-Z0-9_]*$/i.test(p.term)){const all=await read('/rest/api/2/project',auth);if(!Array.isArray(all))throw new JiraError('Danh sách dự án không hợp lệ.',502);const keys=all.map(x=>String(x.key||'')).filter(k=>/^[A-Z][A-Z0-9_]*$/.test(k)&&k.startsWith(p.term.toUpperCase())).slice(0,30);if(keys.length)filter=' AND (project in ('+keys.map(quoteJql).join(',')+') OR summary ~ '+quoteJql(phrase)+')';}
 }
 const result=await searchRows(base+filter+' ORDER BY updated DESC, key ASC',p.startAt,auth);return result;
}
async function breadcrumb(query,auth){const key=String(query.key||'').toUpperCase();if(!KEY.test(key))throw new JiraError('Mã không hợp lệ.',400);let link='',warning='';try{link=(await require('./jira-working-tree').metadata(auth)).link;}catch(e){if(e.status===401)throw e;warning='Chưa đọc được Epic Link; chỉ hiển thị quan hệ cha đã xác minh.';}let next=key,path=[],seen=new Set();while(next&&path.length<8&&!seen.has(next)){seen.add(next);try{const raw=await read('/rest/api/2/issue/'+encodeURIComponent(next)+'?fields=summary,project,issuetype,parent'+(link?','+link:''),auth),item=publicIssue(raw);if(!item)break;path.unshift(item);const epic=raw.fields?.[link];next=item.parent||(typeof epic==='string'&&KEY.test(epic)?epic:KEY.test(epic?.key||'')?epic.key:'');}catch(e){if(e.status===401)throw e;if(!path.length)throw e;warning='Một phần đường dẫn không đọc được với quyền hiện tại.';break;}}if(next)warning=warning||'Đường dẫn chưa đầy đủ.';return {path,warning};}
module.exports={plan,suggestions,breadcrumb,filterClause};
