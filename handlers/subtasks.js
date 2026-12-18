'use strict';

const { sendJson, methodNotAllowed } = require('../lib/http');
const { getSession, clearSessionCookie } = require('../lib/session');
const { createProgressChannel } = require('../lib/progress');
const { createPerf } = require('../lib/perf');
const { FILTER_MAX_ISSUES, WORKLOG_SUBTASK_JQL } = require('../lib/config');
const { JiraError, searchWorklogCandidateSubtasks } = require('../lib/jira');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const session = getSession(req);
  if (!session) return sendJson(res, 401, { ok: false, error: 'Vui lòng đăng nhập Jira.' });

  try {
    const perf=createPerf(),report=createProgressChannel(req,res);
    res.qjlCompletePhase='Đã cập nhật danh sách Sub-task';
    report(5,'Đang tìm Sub-task trên Jira');
    const result = await perf.step('subtaskPages',()=>searchWorklogCandidateSubtasks(session, FILTER_MAX_ISSUES,{onProgress:(done,total)=>report(total?10+85*done/total:95,`Đã tải ${done}/${total} Sub-task`)}));
    const issues = result.issues.map(issue => ({
      id: issue?.id || '',
      key: issue?.key || '',
      summary: issue?.fields?.summary || '',
      project: issue?.fields?.project?.key || '',
      status: issue?.fields?.status?.name || '',
      issueTypeId: String(issue?.fields?.issuetype?.id || ''),
      isSubtask: typeof issue?.fields?.issuetype?.subtask === 'boolean' ? issue.fields.issuetype.subtask : null,
      issueType: issue?.fields?.issuetype?.name || '',
      priority: issue?.fields?.priority?.name || '',
      timeSpentSeconds: Number(issue?.fields?.timespent || 0),
      created: issue?.fields?.created || ''
    })).filter(issue => issue.key);

    return sendJson(res, 200, {
      ok: true,
      performance: perf.snapshot(),
      source: 'fixed-jql',
      query: WORKLOG_SUBTASK_JQL,
      count: issues.length,
      total: result.total,
      truncated: result.truncated,
      issues
    });
  } catch (error) {
    if (error instanceof JiraError) {
      if (error.status === 401 && !res.headersSent) res.setHeader('Set-Cookie', clearSessionCookie());
      return sendJson(res, error.status || 500, { ok: false, error: error.message, details: error.details || undefined });
    }
    return sendJson(res, 500, { ok: false, error: 'Không tải được danh sách Sub-task chưa logwork.' });
  }
};
