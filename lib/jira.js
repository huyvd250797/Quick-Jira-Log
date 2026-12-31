'use strict';

const { JIRA_BASE_URL, FILTER_MAX_ISSUES, FILTER_MAX_FILTERS, WORKLOG_SUBTASK_JQL } = require('./config');
const { diagnostics } = require('./jira-diagnostics');
const { mapWithConcurrency, settleMapWithConcurrency } = require('./async');
const { currentJiraReadScope, readIdentity, authIdentity } = require('./jira-read-scope');

class JiraError extends Error {
  constructor(message, status = 500, details = null, code = 'JIRA_ERROR') {
    super(message);
    this.name = 'JiraError';
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

function seraphLoginReason(response) {
  return String(response?.headers?.get?.('x-seraph-loginreason') || '').trim().toUpperCase();
}

function isCaptchaLoginReason(reason) {
  const value = String(reason || '').trim().toUpperCase();
  // Atlassian Seraph có thể trả AUTHENTICATED_FAILED/AUTHENTICATION_FAILED
  // cho một lần xác thực thất bại thông thường. Chỉ AUTHENTICATION_DENIED
  // được coi là tín hiệu CAPTCHA/xác minh bảo mật rõ ràng.
  return value === 'AUTHENTICATION_DENIED';
}

function authenticationError(response, data, { phase = 'login', fallbackPermission = false } = {}) {
  const status = Number(response?.status || 500);
  const loginReason = seraphLoginReason(response);
  const diagnostics = { phase, status, loginReason: loginReason || null, jiraUrl: JIRA_BASE_URL };

  if (isCaptchaLoginReason(loginReason)) {
    return new JiraError(
      'Jira đang yêu cầu xác minh bảo mật. Vui lòng mở Jira trên trình duyệt, hoàn tất CAPTCHA/xác minh rồi quay lại Quick Jira Log.',
      403,
      { ...diagnostics, jiraUrl: JIRA_BASE_URL },
      'JIRA_CAPTCHA_REQUIRED'
    );
  }
  if (status === 401) {
    return new JiraError('Tên đăng nhập hoặc mật khẩu Jira không đúng.', 401, diagnostics, 'JIRA_INVALID_CREDENTIALS');
  }
  if (status === 403 && fallbackPermission) {
    return new JiraError('Tài khoản đăng nhập thành công nhưng không có quyền sử dụng API Jira cần thiết.', 403, { ...diagnostics, jiraResponse: data || null }, 'JIRA_REST_PERMISSION_DENIED');
  }
  if (status === 403) {
    return new JiraError('Jira từ chối đăng nhập. Vui lòng kiểm tra trạng thái tài khoản hoặc xác minh trực tiếp trên Jira.', 403, diagnostics, 'JIRA_AUTH_DENIED');
  }
  return null;
}

function withTimeout(ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

async function safeJson(response) {
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); }
  catch { return { raw: text.slice(0, 600) }; }
}

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function retryDelayMs(response, attempt) {
  const retryAfter = Number(response?.headers?.get?.('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter >= 0) return Math.min(retryAfter * 1000, 2500);
  return Math.min(250 * (2 ** attempt), 1200);
}

async function jiraFetch(path, options = {}, auth) {
  const verb=String(options.method||'GET').toUpperCase();
  if(!['GET','HEAD'].includes(verb)&&!(verb==='POST'&&path==='/rest/api/2/search'))require('./calendar-read-cache').invalidate(auth);
  const scope = currentJiraReadScope();
  if (!scope) return jiraFetchUnshared(path, options, auth);
  const method = String(options.method || 'GET').toUpperCase();
  const readOnly = method === 'GET' || method === 'HEAD' || (method === 'POST' && path === '/rest/api/2/search');
  if (!readOnly) {
    // A read-back after any mutation must never join a read started before it.
    scope.pending.clear();
    return jiraFetchUnshared(path, options, auth);
  }
  const identity = readIdentity([JIRA_BASE_URL, path, method, options.body, options.headers, options.timeoutMs || 15000, authIdentity(auth)]);
  const copy = result => ({ ...result, data: structuredClone(result.data) });
  const existing = scope.pending.get(identity);
  if (existing) { existing.shared = true; return copy(await existing.promise); }
  const pending = { promise: jiraFetchUnshared(path, options, auth), shared: false };
  scope.pending.set(identity, pending);
  try { const result = await pending.promise; return pending.shared ? copy(result) : result; }
  finally { if (scope.pending.get(identity) === pending) scope.pending.delete(identity); }
}

async function jiraFetchUnshared(path, options = {}, auth) {
  const method = String(options.method || 'GET').toUpperCase();
  const safeToRetry = method === 'GET' || method === 'HEAD';
  const maxAttempts = safeToRetry ? 3 : 1;
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };

  if (auth?.mode === 'session' && auth.cookie) headers.Cookie = auth.cookie;
  if (auth?.mode === 'basic' && auth.username && auth.password) {
    headers.Authorization = `Basic ${Buffer.from(`${auth.username}:${auth.password}`).toString('base64')}`;
  }

  let lastNetworkError = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const cancelled=currentJiraReadScope()?.signal;if(cancelled?.aborted)throw new JiraError('Đã ngưng truy vấn.',409,null,'OPERATION_CANCELLED');
    const timer = withTimeout(options.timeoutMs || 15000);
    try {
      const response = await fetch(`${JIRA_BASE_URL}${path}`, {
        method,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: cancelled ? AbortSignal.any([timer.signal,cancelled]) : timer.signal,
        redirect: 'manual'
      });
      const data = await safeJson(response);
      if (safeToRetry && [429, 502, 503, 504].includes(response.status) && attempt < maxAttempts - 1) {
        timer.done();
        await sleep(retryDelayMs(response, attempt));
        continue;
      }
      return { response, data, attempts: attempt + 1 };
    } catch (error) {
      lastNetworkError = error;if(cancelled?.aborted)throw new JiraError('Đã ngưng truy vấn.',409,null,'OPERATION_CANCELLED');
      if ((!safeToRetry || attempt >= maxAttempts - 1)) {
        if (error?.name === 'AbortError') throw new JiraError('Jira phản hồi quá lâu. Vui lòng thử lại.', 504);
        throw new JiraError('Không thể kết nối Jira.', 502, error?.message || null);
      }
      await sleep(Math.min(250 * (2 ** attempt), 1200));
    } finally {
      timer.done();
    }
  }
  throw new JiraError('Không thể kết nối Jira.', 502, lastNetworkError?.message || null);
}

async function loginWithPassword(username, password) {
  const startedAt = Date.now();
  const sessionAttempt = await jiraFetch('/rest/auth/1/session', {
    method: 'POST',
    body: { username, password }
  });

  const sessionReason = seraphLoginReason(sessionAttempt.response);
  const sessionStatus = sessionAttempt.response.status;

  if (sessionAttempt.response.ok && sessionAttempt.data?.session?.name && sessionAttempt.data?.session?.value) {
    const auth = {
      mode: 'session',
      cookie: `${sessionAttempt.data.session.name}=${sessionAttempt.data.session.value}`,
      username
    };
    try {
      const me = await getMyself(auth);
      console.info('[QJL AUTH]', { phase: 'session', status: sessionStatus, loginReason: sessionReason || null, category: 'SUCCESS', durationMs: Date.now() - startedAt });
      return { auth, me };
    } catch (error) {
      if (error instanceof JiraError && error.status === 403 && error.code === 'JIRA_ERROR') {
        error.code = 'JIRA_REST_PERMISSION_DENIED';
        error.message = 'Tài khoản đăng nhập thành công nhưng không có quyền sử dụng API Jira cần thiết.';
      }
      console.warn('[QJL AUTH]', { phase: 'session-profile', status: error?.status || 500, category: error?.code || 'PROFILE_ERROR', durationMs: Date.now() - startedAt });
      throw error;
    }
  }

  // Quan trọng: 401/403 là một lần xác thực thất bại thật sự. Dừng ngay để tránh
  // biến 1 lần bấm Login thành 2 failed attempts và đẩy Jira vào CAPTCHA.
  const directAuthError = authenticationError(sessionAttempt.response, sessionAttempt.data, { phase: 'session' });
  if (directAuthError && [401, 403].includes(sessionStatus)) {
    console.warn('[QJL AUTH]', { phase: 'session', status: sessionStatus, loginReason: sessionReason || null, category: directAuthError.code, durationMs: Date.now() - startedAt });
    throw directAuthError;
  }

  // Chỉ fallback Basic khi endpoint session thực sự không được Jira hiện tại hỗ trợ.
  // 404/405/501 không phải failed credential attempt, nên fallback này không nhân đôi
  // số lần đăng nhập sai của người dùng.
  if (![404, 405, 501].includes(sessionStatus)) {
    console.warn('[QJL AUTH]', { phase: 'session', status: sessionStatus, loginReason: sessionReason || null, category: 'SESSION_ENDPOINT_ERROR', durationMs: Date.now() - startedAt });
    throw new JiraError('Jira không chấp nhận kiểu đăng nhập Username/Password hiện tại.', 502, {
      sessionStatus,
      loginReason: sessionReason || null,
      jiraUrl: JIRA_BASE_URL
    }, 'JIRA_LOGIN_UNSUPPORTED');
  }

  const basicAuth = { mode: 'basic', username, password };
  const meAttempt = await jiraFetch('/rest/api/2/myself', {}, basicAuth);
  if (meAttempt.response.ok) {
    console.info('[QJL AUTH]', { phase: 'basic-fallback', status: meAttempt.response.status, loginReason: seraphLoginReason(meAttempt.response) || null, category: 'SUCCESS', durationMs: Date.now() - startedAt });
    return { auth: basicAuth, me: meAttempt.data };
  }

  const fallbackError = authenticationError(meAttempt.response, meAttempt.data, { phase: 'basic-fallback', fallbackPermission: true });
  if (fallbackError) {
    console.warn('[QJL AUTH]', { phase: 'basic-fallback', status: meAttempt.response.status, loginReason: seraphLoginReason(meAttempt.response) || null, category: fallbackError.code, durationMs: Date.now() - startedAt });
    throw fallbackError;
  }

  throw new JiraError('Jira không chấp nhận kiểu đăng nhập Username/Password hiện tại.', 502, {
    sessionStatus,
    basicStatus: meAttempt.response.status,
    jiraUrl: JIRA_BASE_URL
  }, 'JIRA_LOGIN_UNSUPPORTED');
}

async function getMyself(auth) {
  const { response, data } = await jiraFetch('/rest/api/2/myself', {}, auth);
  const reason = seraphLoginReason(response);
  if (isCaptchaLoginReason(reason)) {
    throw new JiraError(
      'Jira đang yêu cầu xác minh bảo mật. Vui lòng mở Jira trên trình duyệt, hoàn tất CAPTCHA/xác minh rồi quay lại Quick Jira Log.',
      403,
      { phase: 'myself', status: response.status, loginReason: reason, jiraUrl: JIRA_BASE_URL },
      'JIRA_CAPTCHA_REQUIRED'
    );
  }
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, { phase: 'myself', jiraUrl: JIRA_BASE_URL }, 'JIRA_SESSION_EXPIRED');
  if (response.status === 403) throw new JiraError('Tài khoản Jira không có quyền dùng API này.', 403, data, 'JIRA_REST_PERMISSION_DENIED');
  if (!response.ok) throw new JiraError('Không đọc được thông tin tài khoản Jira.', response.status, data);
  return data;
}

async function getIssue(key, auth) {
  const safeKey = encodeURIComponent(key);
  const { response, data } = await jiraFetch(`/rest/api/2/issue/${safeKey}?fields=project,summary,status`, {}, auth);
  if (response.status === 404) throw new JiraError(`Không tìm thấy issue ${key}.`, 404);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401);
  if (response.status === 403) throw new JiraError('Bạn không có quyền xem issue này.', 403, data);
  if (!response.ok) throw new JiraError('Không kiểm tra được issue Jira.', response.status, data);
  return data;
}

async function getFavouriteFilters(auth) {
  const { response, data } = await jiraFetch('/rest/api/2/filter/favourite', {}, auth);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401);
  if (response.status === 403) throw new JiraError('Bạn không có quyền đọc Jira Filter yêu thích.', 403, data);
  if (!response.ok) throw new JiraError('Không lấy được danh sách Jira Filter yêu thích.', response.status, data);
  return Array.isArray(data) ? data : [];
}

async function searchFiltersByName(name, auth) {
  const params = new URLSearchParams({ filterName: name, maxResults: '100', expand: 'jql' });
  const { response, data } = await jiraFetch(`/rest/api/2/filter/search?${params.toString()}`, {}, auth);
  if (response.status === 404 || response.status === 405) return [];
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401);
  if (response.status === 403) return [];
  if (!response.ok) return [];
  if (Array.isArray(data?.values)) return data.values;
  if (Array.isArray(data)) return data;
  return [];
}



function unpackFilterList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.values)) return data.values;
  return [];
}

function dedupeFilters(filters) {
  const seen = new Set();
  const out = [];
  for (const filter of filters || []) {
    const id = String(filter?.id || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(filter);
  }
  return out;
}

function ownerMatches(filter, me, auth) {
  const owner = filter?.owner || {};
  const ownerValues = [owner.name, owner.key, owner.accountId, owner.emailAddress].filter(Boolean).map(v => String(v).toLowerCase());
  if (!ownerValues.length) return false;
  const mine = [me?.name, me?.key, me?.accountId, me?.emailAddress, auth?.username].filter(Boolean).map(v => String(v).toLowerCase());
  return ownerValues.some(v => mine.includes(v));
}

async function listSelectableFilters(auth, maxTotal = FILTER_MAX_FILTERS) {
  const limit = Math.max(1, Math.min(Number(maxTotal) || FILTER_MAX_FILTERS, 200));

  // Jira Cloud / một số bản Jira Data Center mới: trả về các filter do user sở hữu,
  // có thể kèm filter yêu thích. Đây là endpoint ưu tiên vì đúng nhu cầu "filter của tôi".
  const myParams = new URLSearchParams({ includeFavourites: 'true', expand: 'jql', maxResults: String(limit) });
  const myAttempt = await jiraFetch(`/rest/api/2/filter/my?${myParams.toString()}`, {}, auth);
  if (myAttempt.response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401);
  // 403 ở /filter/my chỉ có nghĩa endpoint này không được phép trên Jira hiện tại; tiếp tục fallback.
  if (myAttempt.response.status === 403) { /* fallback below */ }
  if (myAttempt.response.ok) {
    const mine = dedupeFilters(unpackFilterList(myAttempt.data)).slice(0, limit);
    if (mine.length) return mine;
  }

  const me = await getMyself(auth);
  const candidates = [];

  // Jira Server/Data Center mới hơn có filter/search. Thử owner hiện tại trước.
  const ownerCandidates = [me?.name, me?.key, auth?.username].filter(Boolean);
  for (const owner of [...new Set(ownerCandidates)]) {
    const params = new URLSearchParams({ owner: String(owner), maxResults: String(limit), expand: 'jql' });
    const attempt = await jiraFetch(`/rest/api/2/filter/search?${params.toString()}`, {}, auth);
    if (attempt.response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401);
    if (attempt.response.status === 403) continue;
    if (attempt.response.ok) {
      const found = unpackFilterList(attempt.data);
      const owned = found.filter(filter => ownerMatches(filter, me, auth));
      candidates.push(...(owned.length ? owned : found));
    }
  }

  // Favourite luôn là fallback ổn định trên Jira Server/Data Center cũ.
  try { candidates.push(...await getFavouriteFilters(auth)); } catch (error) {
    if (error?.status === 401) throw error;
  }

  // Nếu search endpoint tồn tại nhưng tham số owner khác nhau giữa các phiên bản,
  // lấy thêm danh sách visible rồi giữ các filter xác định được là của user. Nhờ vậy
  // filter do user tạo nhưng chưa Favourite vẫn có thể xuất hiện.
  {
    const params = new URLSearchParams({ maxResults: String(limit), expand: 'jql' });
    const attempt = await jiraFetch(`/rest/api/2/filter/search?${params.toString()}`, {}, auth);
    if (attempt.response.ok) {
      const visible = unpackFilterList(attempt.data);
      const ownedVisible = visible.filter(f => ownerMatches(f, me, auth));
      if (ownedVisible.length) candidates.push(...ownedVisible);
      else if (!candidates.length) candidates.push(...visible.filter(f => f?.favourite === true));
    }
  }

  const filters = dedupeFilters(candidates).slice(0, limit);
  if (!filters.length) {
    throw new JiraError('Không tìm thấy Jira Filter nào của tài khoản hiện tại. Hãy tạo hoặc Favourite ít nhất một filter trên Jira.', 404);
  }
  return filters;
}

async function getFilter(filterId, auth) {
  const { response, data } = await jiraFetch(`/rest/api/2/filter/${encodeURIComponent(filterId)}?expand=jql`, {}, auth);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401);
  if (response.status === 403) throw new JiraError('Bạn không có quyền xem Jira Filter này.', 403, data);
  if (response.status === 404) throw new JiraError('Jira Filter không còn tồn tại hoặc bạn không có quyền xem.', 404);
  if (!response.ok) throw new JiraError('Không đọc được Jira Filter.', response.status, data);
  return data;
}

async function resolveFilterByName(name, auth) {
  const wanted = String(name || '').trim().toLocaleLowerCase('vi');
  const favourites = await getFavouriteFilters(auth);
  let found = favourites.find(f => String(f?.name || '').trim().toLocaleLowerCase('vi') === wanted);

  // Nếu filter không được đánh dấu Favourite, Jira Data Center mới hơn có endpoint search.
  if (!found) {
    const searched = await searchFiltersByName(name, auth);
    found = searched.find(f => String(f?.name || '').trim().toLocaleLowerCase('vi') === wanted);
  }

  if (!found?.id) {
    const closeNames = favourites
      .map(f => String(f?.name || '').trim())
      .filter(Boolean)
      .filter(n => n.toLocaleLowerCase('vi').includes('work') || n.toLocaleLowerCase('vi').includes('huyvo'))
      .slice(0, 8);
    throw new JiraError(`Không tìm thấy filter "${name}". Hãy đảm bảo filter tồn tại và tài khoản hiện tại có quyền xem.`, 404, { closeNames });
  }

  if (!found.jql) {
    try { found = await getFilter(found.id, auth); } catch { /* search by filter ID vẫn có thể hoạt động */ }
  }
  return found;
}

async function searchJqlPage(jql, startAt, maxResults, fields, auth) {
  const body = { jql, startAt, maxResults, fields };
  const params = new URLSearchParams({
    jql, startAt: String(startAt), maxResults: String(maxResults),
    fields: Array.isArray(fields) ? fields.join(',') : String(fields || '')
  });
  const get = () => jiraFetch(`/rest/api/2/search?${params.toString()}`, { timeoutMs: 20000 }, auth);
  const post = () => jiraFetch('/rest/api/2/search', { method: 'POST', body, timeoutMs: 20000 }, auth);
  const scope = currentJiraReadScope(), identity = authIdentity(auth);
  const preferGet = scope?.searchGet.has(identity);
  let attempt = await (preferGet ? get() : post());
  // Remember only a successful read method, only within this API operation.
  // If that method later fails, try the original alternative (except on 401).
  if (!attempt.response.ok && attempt.response.status !== 401) {
    const fallback = await (preferGet ? post() : get());
    if (fallback.response.ok || [401, 403].includes(fallback.response.status)) {
      attempt = fallback;
      if (fallback.response.ok) {
        if (preferGet) scope?.searchGet.delete(identity);
        else scope?.searchGet.add(identity);
      }
    }
  }

  if (attempt.response.status === 401) {
    throw new JiraError('Phiên Jira đã hết hạn.', 401, attempt.data);
  }
  if (attempt.response.status === 403) {
    throw new JiraError('Jira từ chối quyền tìm issue bằng JQL hiện tại.', 403, attempt.data);
  }
  return attempt;
}


async function searchWorklogCandidateSubtasks(auth, maxTotal = FILTER_MAX_ISSUES, { onProgress } = {}) {
  const limit = Math.max(1, Math.min(Number(maxTotal) || FILTER_MAX_ISSUES, 1000));
  const fields=['summary','project','status','issuetype','priority','assignee','timespent','created'];
  const take=Math.min(100,limit);
  const read=async(start,size)=>{
    const {response,data}=await searchJqlPage(WORKLOG_SUBTASK_JQL,start,size,fields,auth);
    if(!response.ok)throw new JiraError('Không tải được danh sách Sub-task chưa logwork.',response.status,data);
    const page=Array.isArray(data?.issues)?data.issues:[];
    if(start>0 && Number.isFinite(Number(data?.startAt)) && Number(data.startAt)!==start)throw new JiraError('Jira trả sai trang Sub-task. Vui lòng tải lại.',502);
    return {page,total:Number.isFinite(Number(data?.total))?Number(data.total):start+page.length};
  };
  const first=await read(0,take),total=first.total,wanted=Math.min(limit,total);
  let done=first.page.length;
  onProgress?.(done,wanted);
  // Respect Jira's actual page cap instead of assuming it returns 100 records.
  const size=Math.min(take,first.page.length),offsets=[];
  if(size)for(let start=first.page.length;start<wanted;start+=size)offsets.push(start);
  const pages=await settleMapWithConcurrency(offsets,3,async start=>{
    const count=Math.min(size,wanted-start),result=await read(start,count);
    if(result.page.length!==count)throw new JiraError('Danh sách Sub-task đã thay đổi hoặc Jira trả thiếu trang. Vui lòng tải lại.',502);
    done+=result.page.length;onProgress?.(done,wanted);return result.page;
  });
  const failed=pages.find(p=>p.status==='rejected');
  if(failed)throw failed.reason;
  const issues=[...first.page,...pages.flatMap(p=>p.value)];
  if(issues.length<wanted||new Set(issues.map(i=>i.key)).size!==issues.length)throw new JiraError('Jira trả thiếu hoặc trùng trang Sub-task. Vui lòng tải lại.',502);
  return {jql:WORKLOG_SUBTASK_JQL,total,truncated:total>issues.length,issues};
}

async function searchFilterIssues(filter, auth, maxTotal = FILTER_MAX_ISSUES) {
  const id = String(filter?.id || '').trim();
  if (!id) throw new JiraError('Filter Jira không có ID hợp lệ.', 500);

  const jqlCandidates = [
    `filter = ${id}`,
    filter?.jql ? String(filter.jql) : ''
  ].filter(Boolean);
  let lastFailure = null;

  for (const jql of [...new Set(jqlCandidates)]) {
    const issues = [];
    const pageSize = 100;
    let startAt = 0;
    let total = Infinity;
    let failed = false;

    while (startAt < total && issues.length < maxTotal) {
      const take = Math.min(pageSize, maxTotal - issues.length);
      const { response, data } = await searchJqlPage(
        jql, startAt, take, ['summary', 'project', 'status', 'issuetype', 'priority'], auth
      );

      if (!response.ok) {
        lastFailure = { status: response.status, data };
        failed = true;
        break;
      }

      const page = Array.isArray(data?.issues) ? data.issues : [];
      issues.push(...page);
      total = Number.isFinite(Number(data?.total)) ? Number(data.total) : issues.length;
      if (!page.length) break;
      startAt += page.length;
    }

    if (!failed) {
      return {
        total: Number.isFinite(total) ? total : issues.length,
        truncated: Number.isFinite(total) && total > maxTotal,
        issues
      };
    }
  }

  throw new JiraError(`Không chạy được filter "${filter?.name || id}".`, lastFailure?.status || 502, lastFailure?.data || null);
}


function shiftIsoDate(date, days) {
  const match = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return date;
  const value = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
}

async function searchIssuesWorkedOnDate(date, auth, endDate = date, maxTotal = 2000) {
  // Jira Data Center đánh giá worklogDate theo timezone của server, không phải timezone user.
  // Quét thêm ngày liền trước/sau rồi lọc timestamp thật về Asia/Ho_Chi_Minh ở scheduler.
  const from = shiftIsoDate(date, -1);
  const to = shiftIsoDate(endDate, 1);
  const jql = `worklogAuthor = currentUser() AND worklogDate >= "${from}" AND worklogDate <= "${to}" ORDER BY updated DESC`;
  const keys = [];
  let startAt = 0;
  let total = Infinity;
  const pageSize = 100;

  while (startAt < total && keys.length < maxTotal) {
    const { response, data } = await searchJqlPage(jql, startAt, pageSize, ['key'], auth);
    if (!response.ok) throw new JiraError('Không lấy được worklog trong ngày.', response.status, data);
    const page = Array.isArray(data?.issues) ? data.issues : [];
    if(maxTotal===Infinity&&(!Array.isArray(data?.issues)||data?.total==null||!Number.isSafeInteger(Number(data.total))||Number(data.total)<startAt+page.length||(data.startAt!=null&&Number(data.startAt)!==startAt)||page.some(i=>!i?.key||keys.includes(i.key))))throw new JiraError('Jira trả thiếu hoặc lặp trang task; chưa xác nhận đủ lịch.',502);
    keys.push(...page.map(i => i?.key).filter(Boolean));
    total = Number.isFinite(Number(data?.total)) ? Number(data.total) : keys.length;
    if (!page.length) break;
    startAt += page.length;
  }
  const result = [...new Set(keys)];
  result.truncated = startAt < total;
  return result;
}

async function getIssueWorklogs(key, auth, {strict=false} = {}) {
  const worklogs = [];
  const seenWorklogIds = new Set();
  let startAt = 0;
  const pageSize = 1000;
  let total = Infinity;

  while (startAt < total) {
    const params = new URLSearchParams({ startAt: String(startAt), maxResults: String(pageSize) });
    const { response, data } = await jiraFetch(`/rest/api/2/issue/${encodeURIComponent(key)}/worklog?${params.toString()}`, {}, auth);
    if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, data);
    if (response.status === 403) throw new JiraError(`Không có quyền đọc worklog của ${key}.`, 403, data);
    if (!response.ok) throw new JiraError(`Không đọc được worklog của ${key}.`, response.status, data);

    const page = Array.isArray(data?.worklogs) ? data.worklogs : [];
    if(strict&&(!Array.isArray(data?.worklogs)||data?.total==null||!Number.isSafeInteger(Number(data.total))||Number(data.total)<startAt+page.length||page.some(x=>!x?.id)))throw new JiraError(`Jira chưa xác nhận đủ worklog của ${key}.`,502);
    if (page.some(entry => entry.id != null && seenWorklogIds.has(String(entry.id)))) {
      throw new JiraError(`Jira trả lặp trang worklog của ${key}.`, 502);
    }
    for (const entry of page) if (entry.id != null) seenWorklogIds.add(String(entry.id));
    worklogs.push(...page);
    total = Number.isFinite(Number(data?.total)) ? Number(data.total) : worklogs.length;
    if (!page.length) {
      if (startAt < total) throw new JiraError(`Jira trả thiếu trang worklog của ${key}.`, 502);
      break;
    }
    if (startAt > 0 && Number.isFinite(Number(data?.startAt)) && Number(data.startAt) !== startAt) {
      throw new JiraError(`Jira không hỗ trợ phân trang worklog của ${key}.`, 502);
    }
    startAt += page.length;
  }
  return worklogs;
}



async function searchIssueKeysByJql(jql, auth, maxTotal = 2000) {
  const keys = [];
  let startAt = 0;
  let total = Infinity;
  const pageSize = 100;

  while (startAt < total && keys.length < maxTotal) {
    const take = Math.min(pageSize, maxTotal - keys.length);
    const { response, data } = await searchJqlPage(jql, startAt, take, ['key'], auth);
    if (!response.ok) throw new JiraError('Không quét được issue Jira để kiểm tra worklog.', response.status, data);
    const page = Array.isArray(data?.issues) ? data.issues : [];
    if(maxTotal===Infinity&&(!Array.isArray(data?.issues)||data?.total==null||!Number.isSafeInteger(Number(data.total))||Number(data.total)<startAt+page.length||(data.startAt!=null&&Number(data.startAt)!==startAt)||page.some(i=>!i?.key||keys.includes(i.key))))throw new JiraError('Jira trả thiếu hoặc lặp trang task; chưa xác nhận đủ lịch.',502);
    keys.push(...page.map(i => i?.key).filter(Boolean));
    total = Number.isFinite(Number(data?.total)) ? Number(data.total) : keys.length;
    if (!page.length) break;
    startAt += page.length;
  }
  const result = [...new Set(keys)];
  result.truncated = startAt < total;
  return result;
}

async function getIssuesByKeys(keys, auth, { extraFields = [], fields = null } = {}) {
  const unique = [...new Set((keys || []).map(key => String(key || '').trim().toUpperCase()).filter(Boolean))];
  const batches = [];
  for (let i = 0; i < unique.length; i += 100) batches.push(unique.slice(i, i + 100));
  const results = await mapWithConcurrency(batches, 3, async batch => {
    const issues = [];
    const quoted = batch.map(key => `"${key.replace(/"/g, '')}"`).join(',');
    const jql = `key in (${quoted})`;
    let startAt = 0, total = batch.length;
    while (startAt < total) {
      const { response, data } = await searchJqlPage(jql, startAt, batch.length, fields || [...new Set(['project', 'summary', 'status', ...extraFields])], auth);
      if (!response.ok) throw new JiraError('Không tải được thông tin issue theo batch từ Jira.', response.status, data);
      const page = Array.isArray(data?.issues) ? data.issues : [];
      total = Number.isFinite(Number(data?.total)) ? Number(data.total) : page.length;
      if (!page.length) {
        if (startAt < total) throw new JiraError('Jira trả thiếu trang thông tin issue.', 502);
        break;
      }
      issues.push(...page);
      startAt += page.length;
    }
    return issues;
  });
  return results.flat();
}

async function searchIssuesWithWorklogDate(date, auth, endDate = date, maxTotal = 3500) {
  const from = shiftIsoDate(date, -1);
  const to = shiftIsoDate(endDate, 1);
  return searchIssueKeysByJql(`worklogDate >= "${from}" AND worklogDate <= "${to}" ORDER BY updated DESC`, auth, maxTotal);
}

async function searchRecentlyWorkedIssues(auth) {
  // Không phụ thuộc worklogDate để bù timezone/index date. Sau đó server vẫn lọc đúng ngày
  // bằng timestamp thật của từng worklog.
  return searchIssueKeysByJql('worklogAuthor = currentUser() AND updated >= -1d ORDER BY updated DESC', auth, 1200);
}

async function searchRecentlyUpdatedIssues(auth) {
  // Bù khoảng trễ index của worklogAuthor/worklogDate và khoảng 1 phút mà
  // /worklog/updated của Jira cố ý chưa trả về. Mọi issue vừa được log tay trên Jira
  // đều được lấy lại worklog trực tiếp rồi lọc theo author + ngày ở server app.
  try {
    return await searchIssueKeysByJql('updated >= -2h ORDER BY updated DESC', auth, 1000);
  } catch (error) {
    if (error?.status === 401) throw error;
    return [];
  }
}

function dateStartMsAtVietnam(date) {
  const ms = Date.parse(`${date}T00:00:00+07:00`);
  return Number.isFinite(ms) ? ms : null;
}

function vietnamToday() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

async function getWorklogsForIds(ids, auth) {
  const unique = [...new Set((ids || []).map(String).filter(Boolean))];
  const out = [];
  for (let i = 0; i < unique.length; i += 1000) {
    const batch = unique.slice(i, i + 1000).map(id => Number(id)).filter(Number.isFinite);
    if (!batch.length) continue;
    const { response, data } = await jiraFetch('/rest/api/2/worklog/list', {
      method: 'POST', body: { ids: batch }, timeoutMs: 20000
    }, auth);
    if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, data);
    // Endpoint global này có thể bị cấm dù user vẫn đọc/log work trên issue bình thường.
    if (response.status === 403 || response.status === 404 || response.status === 405) return null;
    if (!response.ok) throw new JiraError('Không đọc được danh sách worklog Jira.', response.status, data);
    if (Array.isArray(data)) out.push(...data);
    else if (Array.isArray(data?.values)) out.push(...data.values);
  }
  return out;
}

async function getRecentlyChangedWorklogs(date, auth) {
  const dayStart = dateStartMsAtVietnam(date);
  if (dayStart == null) return { supported: false, worklogs: [], changedIds: 0, truncated: false };

  // Chỉ dùng global delta cho ngày gần hiện tại để tránh quét lịch sử toàn Jira quá lớn.
  // Ngày cũ vẫn được kiểm tra bằng JQL worklogDate + worklog từng issue.
  const todayStart = dateStartMsAtVietnam(vietnamToday());
  if (todayStart == null || dayStart < todayStart - 2 * 86400000 || dayStart > todayStart + 86400000) {
    return { supported: false, worklogs: [], changedIds: 0, truncated: false, skippedForAge: true };
  }

  let cursor = dayStart;
  const ids = [];
  let supported = true;
  let truncated = false;
  const maxPages = 20;

  for (let pageNo = 0; pageNo < maxPages; pageNo++) {
    const { response, data } = await jiraFetch(`/rest/api/2/worklog/updated?since=${encodeURIComponent(String(cursor))}`, {
      timeoutMs: 20000
    }, auth);
    if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, data);
    // /worklog/updated là nguồn bổ trợ; 403 không được làm logout/chặn logwork.
    if (response.status === 403 || response.status === 404 || response.status === 405) {
      supported = false;
      break;
    }
    if (!response.ok) throw new JiraError('Không đọc được worklog delta từ Jira.', response.status, data);

    const values = Array.isArray(data?.values) ? data.values : [];
    ids.push(...values.map(v => v?.worklogId).filter(v => v != null));
    const lastPage = data?.lastPage === true || data?.isLastPage === true;
    if (lastPage || !values.length) break;

    let next = NaN;
    if (data?.nextPage) {
      try { next = Number(new URL(data.nextPage).searchParams.get('since')); } catch { /* use until */ }
    }
    if (!Number.isFinite(next)) next = Number(data?.until);
    if (!Number.isFinite(next)) break;
    if (next <= cursor) next = cursor + 1;
    cursor = next;
    if (pageNo === maxPages - 1) truncated = true;
  }

  if (!supported) return { supported: false, worklogs: [], changedIds: 0, truncated: false };
  const worklogs = await getWorklogsForIds(ids, auth);
  if (worklogs == null) return { supported: false, worklogs: [], changedIds: ids.length, truncated };
  return { supported: true, worklogs, changedIds: ids.length, truncated };
}


async function getIssueTransitions(key, auth) {
  const { response, data } = await jiraFetch(`/rest/api/2/issue/${encodeURIComponent(key)}/transitions?expand=transitions.fields`, {}, auth);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, data);
  if (response.status === 403) return [];
  if (!response.ok) return [];
  return Array.isArray(data?.transitions) ? data.transitions : [];
}

function normalizedStatusName(value) {
  return String(value || '').trim().toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function statusLooksDone(status) {
  const category = normalizedStatusName(status?.statusCategory?.key || status?.statusCategory?.name);
  const name = normalizedStatusName(status?.name);
  return category === 'done' || ['done', 'hoan thanh', 'completed', 'complete', 'closed', 'resolved'].includes(name);
}

function statusLooksInProgress(status) {
  const category = normalizedStatusName(status?.statusCategory?.key || status?.statusCategory?.name);
  const name = normalizedStatusName(status?.name);
  return category === 'indeterminate' || [
    'in progress', 'inprogress', 'doing', 'processing',
    'dang thuc hien', 'dang xu ly', 'dang lam'
  ].includes(name);
}

function statusLooksTodo(status) {
  const category = normalizedStatusName(status?.statusCategory?.key || status?.statusCategory?.name);
  const name = normalizedStatusName(status?.name);
  return category === 'new' || ['to do', 'todo', 'open', 'new', 'backlog'].includes(name);
}

function findTransitionToInProgress(transitions = []) {
  const targetNames = [
    'in progress', 'inprogress', 'doing', 'processing', 'working', 'active',
    'dang thuc hien', 'dang xu ly', 'dang lam'
  ];
  const exact = transitions.find(t => targetNames.includes(normalizedStatusName(t?.to?.name)));
  const named = transitions.find(t => [
    'start progress', 'start work', 'in progress', 'begin progress',
    'bat dau xu ly', 'bat dau thuc hien', 'dang thuc hien', 'dang xu ly'
  ].includes(normalizedStatusName(t?.name)));
  // Chỉ dùng statusCategory làm fallback cuối và loại các bước Review/Test để tránh chuyển sai workflow.
  const category = transitions.find(t => {
    const toName = normalizedStatusName(t?.to?.name);
    return statusLooksInProgress(t?.to) && !/(review|test|qa|verify|approval|cho duyet|kiem thu)/.test(toName);
  });
  return exact || named || category || null;
}

function findTransitionToDone(transitions = []) {
  const doneNames = ['done', 'hoan thanh', 'completed', 'complete', 'closed', 'resolved', 'finished'];
  const exact = transitions.find(t => doneNames.includes(normalizedStatusName(t?.to?.name)));
  const named = transitions.find(t => [
    'done', 'hoan thanh', 'completed', 'complete', 'close', 'closed', 'resolve', 'resolved', 'finish', 'finished'
  ].includes(normalizedStatusName(t?.name)));
  // Fallback statusCategory=done nhưng không bao giờ tự chọn Cancel/Reject.
  const category = transitions.find(t => {
    const toName = normalizedStatusName(t?.to?.name);
    const actionName = normalizedStatusName(t?.name);
    return statusLooksDone(t?.to) && !/(cancel|reject|decline|wont|won't|huy|tu choi)/.test(`${toName} ${actionName}`);
  });
  return exact || named || category || null;
}

async function executeIssueTransition(key, transition, auth) {
  if (!transition?.id) return { ok: false, code: 'MISSING_TRANSITION' };
  const { response, data } = await jiraFetch(`/rest/api/2/issue/${encodeURIComponent(key)}/transitions`, {
    method: 'POST',
    body: { transition: { id: String(transition.id) } }
  }, auth);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, data);
  if (response.status === 403) {
    return { ok: false, code: 'TRANSITION_FORBIDDEN', message: 'Tài khoản không có quyền chuyển trạng thái issue.' };
  }
  if (!response.ok && response.status !== 204) {
    return { ok: false, code: 'TRANSITION_FAILED', message: 'Jira từ chối chuyển trạng thái issue.', details: data };
  }
  return {
    ok: true,
    transitionId: String(transition.id),
    status: transition?.to?.name || transition?.name || ''
  };
}

// Sau khi logwork: nếu issue đang To Do thì bắt buộc đi qua In Progress rồi mới Done.
// Nếu issue đã In Progress thì chỉ chuyển Done; nếu đã Done thì giữ nguyên.
async function transitionIssueToDone(key, auth, issue = null) {
  let currentIssue = issue || await getIssue(key, auth);
  const initialStatus = currentIssue?.fields?.status?.name || '';
  const path = initialStatus ? [initialStatus] : [];
  const steps = [];

  if (statusLooksDone(currentIssue?.fields?.status)) {
    return { ok: true, alreadyDone: true, status: initialStatus || 'Done', path, steps };
  }

  const startedFromTodo = statusLooksTodo(currentIssue?.fields?.status);

  // Step 1: To Do (hoặc trạng thái chưa chạy) -> In Progress.
  if (!statusLooksInProgress(currentIssue?.fields?.status)) {
    const transitions = await getIssueTransitions(key, auth);
    const toInProgress = findTransitionToInProgress(transitions);

    if (toInProgress?.id) {
      const moved = await executeIssueTransition(key, toInProgress, auth);
      if (!moved.ok) {
        return {
          ok: false,
          code: moved.code || 'IN_PROGRESS_TRANSITION_FAILED',
          message: moved.message || 'Worklog đã tạo nhưng chưa chuyển được sang In Progress.',
          status: currentIssue?.fields?.status?.name || initialStatus,
          path,
          steps
        };
      }
      const inProgressStatus = toInProgress?.to?.name || moved.status || 'In Progress';
      steps.push({ from: currentIssue?.fields?.status?.name || initialStatus, to: inProgressStatus, transitionId: moved.transitionId });
      if (!path.length || path[path.length - 1] !== inProgressStatus) path.push(inProgressStatus);

      // POST transition đã xác nhận thành công và có status đích; không cần GET issue lại.
      // Chờ rất ngắn để Jira mở transition kế tiếp rồi tiếp tục sang Done.
      currentIssue = { fields: { status: toInProgress?.to || { name: inProgressStatus } } };
      await sleep(60);
    } else if (startedFromTodo) {
      return {
        ok: false,
        code: 'NO_IN_PROGRESS_TRANSITION',
        message: 'Worklog đã tạo nhưng workflow không có transition To Do → In Progress.',
        status: currentIssue?.fields?.status?.name || initialStatus,
        path,
        steps
      };
    }
  }

  if (statusLooksDone(currentIssue?.fields?.status)) {
    const doneStatus = currentIssue?.fields?.status?.name || 'Done';
    if (!path.length || path[path.length - 1] !== doneStatus) path.push(doneStatus);
    return { ok: true, status: doneStatus, path, steps };
  }

  // Step 2: In Progress -> Done.
  const transitions = await getIssueTransitions(key, auth);
  const toDone = findTransitionToDone(transitions);
  if (!toDone?.id) {
    return {
      ok: false,
      code: 'NO_DONE_TRANSITION',
      message: steps.length
        ? 'Đã chuyển sang In Progress nhưng workflow hiện tại không có transition sang Done.'
        : 'Worklog đã tạo nhưng workflow hiện tại không có transition sang Done.',
      status: currentIssue?.fields?.status?.name || path[path.length - 1] || initialStatus,
      path,
      steps
    };
  }

  const movedDone = await executeIssueTransition(key, toDone, auth);
  if (!movedDone.ok) {
    return {
      ok: false,
      code: movedDone.code || 'DONE_TRANSITION_FAILED',
      message: steps.length
        ? 'Đã chuyển sang In Progress nhưng chưa chuyển được sang Done.'
        : (movedDone.message || 'Worklog đã tạo nhưng chưa chuyển được sang Done.'),
      status: currentIssue?.fields?.status?.name || path[path.length - 1] || initialStatus,
      path,
      steps
    };
  }

  const doneStatus = toDone?.to?.name || movedDone.status || 'Done';
  steps.push({ from: currentIssue?.fields?.status?.name || path[path.length - 1] || '', to: doneStatus, transitionId: movedDone.transitionId });
  if (!path.length || path[path.length - 1] !== doneStatus) path.push(doneStatus);
  return { ok: true, transitionId: movedDone.transitionId, status: doneStatus, path, steps };
}



async function updateWorklog(key, worklogId, { started, seconds, description }, auth) {
  const endpoint = `/rest/api/2/issue/${encodeURIComponent(key)}/worklog/${encodeURIComponent(worklogId)}`;
  const { response, data } = await jiraFetch(`${endpoint}?adjustEstimate=leave`, {
    method: 'PUT',
    body: { comment: description, started, timeSpentSeconds: seconds }
  }, auth);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401,
    diagnostics({ provider: 'jira', stage: 'updateWorklog', method: 'PUT', endpoint, response, data, auth }), 'JIRA_SESSION_EXPIRED');
  if (!response.ok) {
    const details = diagnostics({ provider: 'jira', stage: 'updateWorklog', method: 'PUT', endpoint, response, data, auth });
    throw new JiraError(`Jira từ chối cập nhật worklog (HTTP ${response.status}).${details.jiraMessage ? ` Jira báo: ${details.jiraMessage}` : ''}`, response.status, details, 'JIRA_WORKLOG_EDIT_REJECTED');
  }
  return data;
}

async function getWorklog(key, worklogId, auth) {
  const endpoint = `/rest/api/2/issue/${encodeURIComponent(key)}/worklog/${encodeURIComponent(worklogId)}`;
  const { response, data } = await jiraFetch(endpoint, { timeoutMs: 3500 }, auth);
  if (!response.ok) throw new JiraError(`Không đọc lại được worklog từ Jira (HTTP ${response.status}).`, response.status,
    diagnostics({ provider: 'jira', stage: 'verifyWorklog', method: 'GET', endpoint, response, data, auth }), 'JIRA_WORKLOG_READ_FAILED');
  return data;
}

async function createWorklog(key, { started, seconds, description }, auth) {
  const { response, data } = await jiraFetch(`/rest/api/2/issue/${encodeURIComponent(key)}/worklog?adjustEstimate=leave`, {
    method: 'POST',
    body: {
      comment: description,
      started,
      timeSpentSeconds: seconds
    }
  }, auth);
  if (response.status === 401) throw new JiraError('Phiên Jira đã hết hạn.', 401, data);
  if (response.status === 403) throw new JiraError('Tài khoản Jira không có quyền Log Work trên issue này.', 403, data);
  if (!response.ok) throw new JiraError('Jira từ chối tạo worklog.', response.status, data);
  return data;
}

async function deleteWorklog(key, worklogId, auth) {
  const { response } = await jiraFetch(`/rest/api/2/issue/${encodeURIComponent(key)}/worklog/${encodeURIComponent(worklogId)}?adjustEstimate=leave`, {
    method: 'DELETE'
  }, auth);
  return response.ok || response.status === 204 || response.status === 404;
}

module.exports = {
  JiraError,
  jiraFetch,
  loginWithPassword,
  seraphLoginReason,
  isCaptchaLoginReason,
  authenticationError,
  getMyself,
  getIssue,
  getFavouriteFilters,
  listSelectableFilters,
  resolveFilterByName,
  searchFilterIssues,
  searchWorklogCandidateSubtasks,
  searchIssuesWorkedOnDate,
  searchIssuesWithWorklogDate,
  searchRecentlyWorkedIssues,
  searchRecentlyUpdatedIssues,
  getRecentlyChangedWorklogs,
  getIssuesByKeys,
  getIssueWorklogs,
  getWorklog,
  createWorklog,
  updateWorklog,
  deleteWorklog,
  getIssueTransitions,
  transitionIssueToDone,
  statusLooksDone,
  statusLooksInProgress,
  statusLooksTodo,
  findTransitionToInProgress,
  findTransitionToDone
};
