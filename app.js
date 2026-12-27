'use strict';

const APP_VERSION = '1.50.18';
const STORAGE = {
  prefs: 'quick-jira-log:prefs:v1',
  recent: 'quick-jira-log:recent-issues:v1',
  lastLog: 'quick-jira-log:last-log:v1',
  audit: 'quick-jira-log:audit:v1',
  theme: 'quick-jira-log:theme:v1',
  projectColors: 'quick-jira-log:project-colors:v1',
  projectPaletteHistory: 'quick-jira-log:project-palette:last-random:v1',
  sessionDate: 'quick-jira-log:session-log-date:v1'
};

const $ = id => document.getElementById(id);
const state = {
  user: null,
  toastTimer: null,
  warningToastTimer: null,
  filterIssues: [],
  filterLoaded: false,
  filterLoading: false,
  bulkMode: false,
  bulkSelectedKeys: new Set(),
  bulkDrafts: new Map(),
  issueLookupTimer: null,
  issueLookupSeq: 0,
  lastAutoIssueKey: '',
  currentIssueSummary: '',
  prefs: { lastProject: '', lastTimeSpent: '' },
  recentIssues: [],
  lastLog: null,
  auditHistory: [],
  settingsScrollY: 0,
  deferredInstallPrompt: null,
  quickHandled: false,
  bootFinished: false,
  summary: { mode: 'week', date: '', project: '', items: [], loading: false, loaded: false, error: '', partial: false, typeNotice: '', seq: 0, detail: null, updated: '' },
  calendarLogContext: null,
  calendarMovePending: false,
  calendarDrafts: new Map(),
  historyItems: [],
  historyLoading: false,
  historyView: 'calendar',
  calendarMode: 'week',
  projectColors: readStorage(STORAGE.projectColors, true) === true,
  projectPalette: {},
  previousProjectPalette: readStorage(STORAGE.projectPaletteHistory, {}) || {},
  calendarFullscreen: false,
  calendarNativeFullscreen: false,
  calendarFullscreenSeq: 0,
  calendarScrollBeforeFullscreen: null,
  dashboardSeq: 0,
  dashboardDate: '',
  dashboardUpdated: 0,
  logProgress: null,
  logProgressTimer: null,
  logProgressHideTimer: null,
  historyLoaded: false,
  historyError: '',
  historyNotice: '',
  historySeq: 0,
  submitInFlight: false,
  bulkSubmitInFlight: false,
  bulkCapacitySeq: 0,
  bulkCapacity: { date: '', regularLoggedMinutes: 0, loading: false, error: '' },
  bulkCapacityPromise: null,
  bulkAllocation: { autoApplied: false, userEdited: false, remainingMinutes: 0, message: '' },
  singleCapacitySeq: 0,
  singleCapacity: { date: '', regularLoggedMinutes: 0, loading: false, error: '' },
  mobileEditorScrollY: 0,
  mobileSheetDrag: null,
  theme: 'light',
  logAndNextRequested: false,
  loginInFlight: false,
  invalidLoginCount: 0,
  loginCooldownUntil: 0,
  loginCooldownTimer: null,
  captchaRequired: false,
  historyCache: new Map(),
  historyRevision: 0,
  dayAuditCache: new Map(),
  dayAuditRevision: 0,
  apiInflight: new Map(),
  apiEpoch: 0,
  swUpdateRegistration: null,
  swReloading: false,
  confirmResolver: null,
  confirmOpen: false
};


const UI_MOTION_MS = 170;
const uiAnimationTimers = new WeakMap();
const correctionDesktopQuery = window.matchMedia('(min-width: 900px)');
const correctionPanelHome = $('worklogCorrectionPanel').parentElement;
let correctionSource = null;
let loginInputRevision = 0;
let rememberedLoginLoadSeq = 0;
let correctionInitialOvertime = false;
let correctionOvertimeTouched = false;
let correctionMotion = null;
let correctionMotionSeq = 0;
let correctionCloseJob = null;
let correctionBackground = null;
let correctionTouch = null;
let correctionSheetDrag = null;

function reduceMotionEnabled() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function clearUiAnimation(el) {
  if (!el) return;
  const timer = uiAnimationTimers.get(el);
  if (timer) clearTimeout(timer);
  uiAnimationTimers.delete(el);
  el.classList.remove('qjl-opening', 'qjl-closing');
}

function showAnimated(el) {
  if (!el) return;
  clearUiAnimation(el);
  el.classList.remove('hidden');
  if (reduceMotionEnabled()) return;
  el.classList.add('qjl-opening');
  const timer = setTimeout(() => {
    el.classList.remove('qjl-opening');
    uiAnimationTimers.delete(el);
  }, UI_MOTION_MS + 30);
  uiAnimationTimers.set(el, timer);
}

function hideAnimated(el, onHidden) {
  if (!el) { onHidden?.(); return; }
  if (el.classList.contains('hidden')) { onHidden?.(); return; }
  clearUiAnimation(el);
  if (reduceMotionEnabled()) {
    el.classList.add('hidden');
    onHidden?.();
    return;
  }
  el.classList.add('qjl-closing');
  const timer = setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('qjl-closing');
    uiAnimationTimers.delete(el);
    onHidden?.();
  }, UI_MOTION_MS);
  uiAnimationTimers.set(el, timer);
}

function animateResultCard() {
  const result = $('resultCard');
  if (result && !result.classList.contains('hidden')) showAnimated(result);
}

function closeLogConfirmation(answer = false) {
  if (state.confirmAccepting) return;
  const overlay = $('logConfirmOverlay');
  const resolver = state.confirmResolver;
  state.confirmResolver = null;
  state.confirmOpen = false;
  if (overlay) {
    overlay.setAttribute('aria-hidden', 'true');
    hideAnimated(overlay);
  }
  resolver?.(answer === true);
}

function confirmLogAction({ title, message, rows = [], confirmLabel = 'XÁC NHẬN LOG' } = {}) {
  if (state.confirmOpen) return Promise.resolve(false);
  const overlay = $('logConfirmOverlay');
  if (!overlay) return Promise.resolve(window.confirm(message || 'Xác nhận Logwork?'));
  state.confirmOpen = true;
  syncMobileEditorViewport();
  $('logConfirmTitle').textContent = title || 'Xác nhận Logwork';
  $('logConfirmMessage').textContent = message || 'Worklog sẽ được ghi lên Jira. Hãy kiểm tra lại thông tin trước khi xác nhận.';
  $('logConfirmSummary').innerHTML = rows.map(([label, value]) => `
    <div class="confirm-summary-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>
  `).join('');
  state.confirmAccepting = false;
  $('confirmLogBtn').disabled = false;
  $('confirmLogBtn').removeAttribute('aria-busy');
  $('cancelLogConfirmBtn').disabled = false;
  $('confirmLogBtn').textContent = confirmLabel;
  overlay.setAttribute('aria-hidden', 'false');
  showAnimated(overlay);
  setTimeout(() => $('confirmLogBtn')?.focus({ preventScroll: true }), reduceMotionEnabled() ? 0 : 100);
  return new Promise(resolve => { state.confirmResolver = resolve; });
}

function invalidateHistoryCache({preserveHistory=false}={}) {
  state.summary.seq += 1;
  state.summary.items = [];
  state.summary.loaded = false;
  state.summary.loading = false;
  if (state.user && !$('plannerOverlay').classList.contains('hidden')) queueMicrotask(() => { void loadSummary({ force: true }); });
  state.historyCache.clear();
  state.historyRevision += 1;
  state.historySeq += 1;
  state.historyLoading = false;
  if(!preserveHistory){state.historyItems = [];state.historyLoaded = false;}
  state.historyError = '';
  state.historyNotice = '';
}

function invalidateDayAuditCache(date = '') {
  state.dayAuditRevision += 1;
  if (!date) {
    state.dayAuditCache.clear();
    return;
  }
  for (const key of [...state.dayAuditCache.keys()]) {
    if (String(key).startsWith(`${date}|`)) state.dayAuditCache.delete(key);
  }
}

async function fetchDayAudit(date, key = '', { force = false } = {}) {
  const user = state.user, revision = state.dayAuditRevision;
  const cacheKey = `${date}|${String(key || '').toUpperCase()}`;
  const cached = state.dayAuditCache.get(cacheKey);
  if (!force && cached && Date.now() - Number(cached.at || 0) < 15000) return cached.data;
  const path = `/api?action=day-audit&date=${encodeURIComponent(date)}${key ? `&key=${encodeURIComponent(key)}` : ''}&revision=${revision}${force ? '&force=1' : ''}`;
  const data = await api(path, { method: 'GET', cache: 'no-store' });
  if (state.user === user && state.dayAuditRevision === revision) state.dayAuditCache.set(cacheKey, { at: Date.now(), data });
  return data;
}


function createRequestId(prefix = 'qjl') {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function todayLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}


function validLocalDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}

function getSessionLogDate() {
  try {
    const value = sessionStorage.getItem(STORAGE.sessionDate);
    return validLocalDate(value) ? value : todayLocal();
  } catch {
    return todayLocal();
  }
}

function setSessionLogDate(value) {
  const date = validLocalDate(value) ? value : todayLocal();
  try { sessionStorage.setItem(STORAGE.sessionDate, date); } catch {}
  return date;
}

function logWeekday(date) {
  if (!validLocalDate(date)) return '';
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][day];
}

function isWeekendDateClient(date) {
  const match = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const day = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).getUTCDay();
  return day === 0 || day === 6;
}

function overtimeWindowLabel(date) {
  return isWeekendDateClient(date) ? '08:00–12:00 · 13:30–17:30' : '17:30–23:59';
}

function updateSingleOvertimeHint() {
  const hint = $('overtimeHint');
  if (!hint) return;
  const date = $('date')?.value || todayLocal();
  $('overtimeStartField')?.classList.toggle('hidden', !$('overtime')?.checked || !!state.calendarLogContext);
  hint.textContent = $('overtime')?.checked ? `Overtime: ${overtimeWindowLabel(date)}. App sẽ đồng bộ ô OT trên Jira và kiểm tra lại sau lưu.` : 'Giờ thường: 08:00–12:00 · 13:30–17:30, tối đa 8h. Chọn Overtime để log thêm ngoài giờ.';
}

function minutesLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join('') || '0m';
}

function transitionPathLabel(transition) {
  const path = Array.isArray(transition?.path) ? transition.path.filter(Boolean) : [];
  if (path.length > 1) return path.join(' → ');
  return transition?.status || 'Done';
}

function showToast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

const lateLogWarningPicker = globalThis.QJLLateLogWarning?.createWarningPicker?.();

function showWarningToast(message) {
  const el = $('warningToast');
  if (!el || !message) return;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(state.warningToastTimer);
  state.warningToastTimer = setTimeout(() => el.classList.add('hidden'), 6200);
}

function showLateLogWarning(date) {
  const api = globalThis.QJLLateLogWarning;
  if (!api?.shouldWarn?.(date, todayLocal())) return;
  const message = lateLogWarningPicker?.() || api.MESSAGES?.[0];
  if (message) showWarningToast(message);
}

function setLoginError(message = '') {
  const el = $('loginError');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('hidden', !message);
}

function setCaptchaPanel(show, message = '', jiraUrl = '') {
  state.captchaRequired = show === true;
  const panel = $('captchaPanel');
  if (!panel) return;
  panel.classList.toggle('hidden', !state.captchaRequired);
  if (message && $('captchaMessage')) $('captchaMessage').textContent = message;
  if (jiraUrl && $('jiraVerifyBtn')) $('jiraVerifyBtn').href = jiraUrl;
  updateLoginButtonState();
}

function clearLoginCooldown() {
  state.loginCooldownUntil = 0;
  clearTimeout(state.loginCooldownTimer);
  state.loginCooldownTimer = null;
  updateLoginButtonState();
}

function startLoginCooldown(seconds, message = '') {
  const durationMs = Math.max(0, Number(seconds) || 0) * 1000;
  state.loginCooldownUntil = Date.now() + durationMs;
  clearTimeout(state.loginCooldownTimer);
  if (message) setLoginError(message);
  const tick = () => {
    if (Date.now() >= state.loginCooldownUntil) {
      state.loginCooldownUntil = 0;
      state.loginCooldownTimer = null;
      updateLoginButtonState();
      return;
    }
    updateLoginButtonState();
    state.loginCooldownTimer = setTimeout(tick, 500);
  };
  tick();
}

function updateLoginButtonState() {
  const btn = $('loginBtn');
  const retryBtn = $('captchaRetryBtn');
  const remaining = Math.max(0, Math.ceil((state.loginCooldownUntil - Date.now()) / 1000));
  if (btn) {
    btn.disabled = state.loginInFlight || remaining > 0 || state.captchaRequired;
    btn.textContent = state.loginInFlight ? 'ĐANG ĐĂNG NHẬP...' : remaining > 0 ? `THỬ LẠI SAU ${remaining}s` : 'ĐĂNG NHẬP';
  }
  if (retryBtn) {
    retryBtn.disabled = state.loginInFlight || remaining > 0;
    retryBtn.textContent = state.loginInFlight ? 'ĐANG KIỂM TRA...' : remaining > 0 ? `THỬ LẠI SAU ${remaining}s` : 'TÔI ĐÃ XÁC MINH – THỬ LẠI';
  }
}

async function restoreRememberedLogin() {
  if (state.user || state.loginInFlight || loginInputRevision > 0) return;
  const seq = ++rememberedLoginLoadSeq, revision = loginInputRevision;
  try {
    const saved = await QuickJiraCredentials.load();
    if (seq !== rememberedLoginLoadSeq || revision !== loginInputRevision || state.user || state.loginInFlight) return;
    $('rememberLogin').checked = Boolean(saved);
    if (saved) {
      $('username').value = saved.username;
      $('password').value = saved.password;
      setPasswordVisible(false);
      $('rememberLoginHint').textContent = 'Đã điền thông tin đã lưu trên thiết bị này. Bấm Đăng nhập để tiếp tục.';
    }
  } catch (error) {
    if (seq !== rememberedLoginLoadSeq || revision !== loginInputRevision) return;
    $('rememberLogin').checked = false;
    $('rememberLoginHint').textContent = error.message || 'Chưa đọc được đăng nhập đã lưu. Vui lòng nhập lại.';
  }
}

async function performLogin({ captchaRetry = false } = {}) {
  if (state.loginInFlight) return;
  const remaining = Math.max(0, Math.ceil((state.loginCooldownUntil - Date.now()) / 1000));
  if (remaining > 0) {
    showToast(`Hãy chờ ${remaining}s trước khi thử đăng nhập lại.`);
    return;
  }

  const username = $('username')?.value.trim() || '';
  const password = $('password')?.value || '';
  if (!username || !password) {
    setLoginError('Vui lòng nhập ID và mật khẩu Jira.');
    return;
  }

  state.loginInFlight = true;
  setLoginError('');
  updateLoginButtonState();
  try {
    const data = await api('/api?action=login', {
      method: 'POST',
      body: JSON.stringify({ username, password, captchaRetry })
    });
    $('password').value = '';
    let rememberError = '';
    try {
      if ($('rememberLogin').checked) await QuickJiraCredentials.save(username, password);
      else await QuickJiraCredentials.clear();
    } catch {
      rememberError = 'Đăng nhập thành công, nhưng chưa cập nhật được bản lưu trên thiết bị.';
    }
    state.invalidLoginCount = 0;
    clearLoginCooldown();
    setCaptchaPanel(false);
    setLoggedIn(data.user);
    if (rememberError) showToast(rememberError);
    else if (window.QuickJiraProgress) window.QuickJiraProgress.success('Đăng nhập thành công');
    else showToast('Đăng nhập thành công');
  } catch (error) {
    const code = String(error.code || '');
    setLoginError(error.message);

    if (code === 'JIRA_CAPTCHA_REQUIRED') {
      setCaptchaPanel(true, error.message, error.jiraUrl || error.details?.jiraUrl || 'https://task.ascvn.com.vn/');
      showToast('Jira đang yêu cầu xác minh bảo mật. Hãy mở Jira để xác minh.');
      return;
    }

    if (code === 'JIRA_INVALID_CREDENTIALS') {
      state.invalidLoginCount += 1;
      const cooldownSeconds = state.invalidLoginCount >= 2 ? 30 : 3;
      const warning = state.invalidLoginCount >= 2
        ? `${error.message} Bạn đã nhập sai ${state.invalidLoginCount} lần; tạm dừng 30s để tránh Jira kích hoạt CAPTCHA.`
        : `${error.message} Hãy kiểm tra lại trước khi thử tiếp để tránh Jira kích hoạt CAPTCHA.`;
      startLoginCooldown(cooldownSeconds, warning);
      showToast(warning);
      return;
    }

    if (code === 'LOGIN_COOLDOWN' || code === 'LOGIN_RATE_LIMITED') {
      startLoginCooldown(Number(error.retryAfterSeconds || error.details?.retryAfterSeconds || 30), error.message);
      showToast(error.message);
      return;
    }

    showToast(error.message);
  } finally {
    state.loginInFlight = false;
    updateLoginButtonState();
  }
}

function isMobileEditorMode() {
  return window.matchMedia?.('(max-width: 899px)').matches === true;
}

function isDesktopEditorMode() {
  return window.matchMedia?.('(min-width: 900px)').matches === true;
}

function openDesktopEditor(cardId) {
  if (state.calendarLogContext && cardId === 'worklogCard') return true;
  const card = $(cardId);
  if (!card || !isDesktopEditorMode()) return false;
  document.body.classList.add('desktop-editor-open');
  document.body.dataset.desktopEditor = cardId;
  requestAnimationFrame(() => { card.scrollTop = 0; });
  return true;
}

function closeDesktopEditor() {
  document.body.classList.remove('desktop-editor-open');
  delete document.body.dataset.desktopEditor;
}

function syncMobileEditorViewport() {
  if (!isMobileEditorMode()) return;
  if (!document.body.classList.contains('mobile-editor-open') && !state.calendarLogContext && !state.confirmOpen) return;
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const height = viewport?.height || innerHeight;
  const top = viewport?.offsetTop || 0;
  root.style.setProperty('--editor-vvh', `${height}px`);
  root.style.setProperty('--editor-bottom-gap', `${Math.max(0, innerHeight - height - top)}px`);
  root.style.setProperty('--editor-offset-top', `${top}px`);
  root.toggleAttribute('data-editor-compact', height <= 480);
}
window.addEventListener('resize', syncMobileEditorViewport);
window.visualViewport?.addEventListener('resize', syncMobileEditorViewport);
window.visualViewport?.addEventListener('scroll', syncMobileEditorViewport);

function openMobileEditor(cardId) {
  if (state.calendarLogContext && cardId === 'worklogCard') return true;
  const card = $(cardId);
  if (!card || !isMobileEditorMode()) return false;
  card._sheetSettleToken = (card._sheetSettleToken || 0) + 1;
  card.style.transform = ''; card.style.transition = '';
  card.classList.remove('is-snapping', 'is-dragging');
  if (!document.body.classList.contains('mobile-editor-open')) {
    state.mobileEditorScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    document.body.style.top = `-${state.mobileEditorScrollY}px`;
    document.body.classList.add('mobile-editor-open');
  }
  syncMobileEditorViewport();
  $('mobileEditorBackdrop')?.classList.remove('hidden');
  $('mobileEditorBackdrop')?.setAttribute('aria-hidden', 'false');
  $('worklogCard')?.classList.toggle('mobile-bottom-sheet', cardId === 'worklogCard');
  $('bulkCard')?.classList.toggle('mobile-bottom-sheet', cardId === 'bulkCard');
  requestAnimationFrame(() => { card.scrollTop = 0; });
  return true;
}

function closeMobileEditor() {
  $('worklogCard')?.classList.remove('mobile-bottom-sheet');
  $('bulkCard')?.classList.remove('mobile-bottom-sheet');
  for (const card of [$('worklogCard'), $('bulkCard')]) {
    if (!card) continue;
    card.classList.remove('is-dragging', 'is-snapping');
    card.style.transform = '';
    card.style.transition = '';
  }
  const backdrop = $('mobileEditorBackdrop');
  if (backdrop) {
    backdrop.style.opacity = '';
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
  }
  state.mobileSheetDrag = null;
  if (!document.body.classList.contains('mobile-editor-open')) return;
  document.body.classList.remove('mobile-editor-open');
  document.body.style.top = '';
  window.scrollTo(0, state.mobileEditorScrollY || 0);
}

function closeSingleEditorAnimated({ hideResult = true } = {}) {
  if (state.calendarLogContext) return closeCalendarLog();
  state.singleCapacitySeq += 1;
  const card = $('worklogCard');
  const finish = () => {
    document.body.classList.remove('single-log-open');
    if (hideResult) $('resultCard')?.classList.add('hidden');
    closeMobileEditor();
    closeDesktopEditor();
  };
  if (!card || card.classList.contains('hidden')) return finish();
  hideAnimated(card, finish);
}

function dismissMobileEditorCard(cardId) {
  if (cardId === 'bulkCard') {
    resetBulkState();
    return;
  }
  if (cardId === 'worklogCard') {
    $('worklogCard')?.classList.add('hidden');
    document.body.classList.remove('single-log-open');
    $('resultCard')?.classList.add('hidden');
    closeMobileEditor();
  }
}

function settleMobileSheet(card, shouldClose, cardId) {
  if (!card) return;
  card.classList.remove('is-dragging');
  card.classList.add('is-snapping');
  const token = card._sheetSettleToken = (card._sheetSettleToken || 0) + 1;
  const duration = reduceMotionEnabled() ? 0 : 190;
  card.style.transition = `transform ${duration}ms` + ' cubic-bezier(.2,.8,.2,1)';
  if (shouldClose) {
    card.style.transform = 'translateY(105%)';
    const backdrop = $('mobileEditorBackdrop');
    if (backdrop) backdrop.style.opacity = '0';
    setTimeout(() => { if (card._sheetSettleToken === token) dismissMobileEditorCard(cardId); }, duration);
  } else {
    card.style.transform = 'translateY(0)';
    const backdrop = $('mobileEditorBackdrop');
    if (backdrop) backdrop.style.opacity = '';
    setTimeout(() => {
      if (card._sheetSettleToken !== token) return;
      card.classList.remove('is-snapping');
      card.style.transform = '';
      card.style.transition = '';
    }, duration);
  }
}

// Keep native list scrolling, but stop viewport bounce and scroll chaining at its edges.
function setupBulkScrollGuard(card) {
  let touch = null;
  const active = () => !card.classList.contains('hidden') && (document.body.classList.contains('mobile-editor-open') || document.body.dataset.desktopEditor === 'bulkCard');
  const guard = (event, dx, dy) => {
    if (!active() || event.target.closest?.('dialog[open], #logConfirmOverlay:not(.hidden), #backgroundTasks')) return;
    const list = $('bulkItems');
    let node = event.target instanceof Element ? event.target : null;
    // Desktop: the entire dialog is a wheel surface for the task list. Do not
    // let the fixed header/footer or a card's clipped fields swallow scrolling.
    if (event.type === 'wheel' && innerWidth >= 900 && document.body.dataset.desktopEditor === 'bulkCard') {
      if (event.ctrlKey || event.metaKey) return;
      if (node && card.contains(node) && Math.abs(dy) >= Math.abs(dx)) {
        // Expanded descriptions/OT fields retain native scrolling until their
        // boundary; subsequent wheel movement then continues through the list.
        const fields = node.closest('.bulk-item-fields');
        if (fields && fields.querySelector('.bulk-description-details[open], .bulk-overtime:checked')) {
          let inner = node;
          while (inner && inner !== list && list.contains(inner)) {
            if (/auto|scroll/.test(getComputedStyle(inner).overflowY) && inner.scrollHeight > inner.clientHeight + 1 &&
                ((dy > 0 && inner.scrollTop < inner.scrollHeight - inner.clientHeight - 1) || (dy < 0 && inner.scrollTop > 0))) return;
            inner = inner.parentElement;
          }
        }
        if (event.cancelable) event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? list.clientHeight : 1;
        list.scrollTop += dy * unit;
        return;
      }
    }
    if (node && list.contains(node) && Math.abs(dy) >= Math.abs(dx)) {
      while (node && list.contains(node)) {
        const css = getComputedStyle(node);
        if (/auto|scroll/.test(css.overflowY) && node.scrollHeight > node.clientHeight + 1 &&
            ((dy > 0 && node.scrollTop < node.scrollHeight - node.clientHeight - 1) || (dy < 0 && node.scrollTop > 0))) return;
        if (node === list) break;
        node = node.parentElement;
      }
    }
    if (event.cancelable) event.preventDefault();
  };
  document.addEventListener('wheel', e => guard(e, e.deltaX, e.deltaY), {capture:true,passive:false});
  document.addEventListener('touchstart', e => {touch = e.touches.length === 1 ? {x:e.touches[0].clientX,y:e.touches[0].clientY} : null;}, {passive:true});
  document.addEventListener('touchmove', e => {
    if (!touch || e.touches.length !== 1) return;
    const t=e.touches[0],dx=touch.x-t.clientX,dy=touch.y-t.clientY;
    touch={x:t.clientX,y:t.clientY};guard(e,dx,dy);
  }, {capture:true,passive:false});
  document.addEventListener('touchend',()=>{touch=null;},{passive:true});
}

function setupBottomSheetDrag(cardId) {
  const card = $(cardId);
  const handle = card?.querySelector('.bottom-sheet-drag-handle');
  if (!card || !handle) return;

  const targets = (cardId === 'bulkCard' ? [handle] : [handle, card.querySelector('.worklog-sticky-header')]).filter(Boolean);
  if (cardId === 'bulkCard') setupBulkScrollGuard(card);
  const listen = (type, listener) => targets.forEach(target => target.addEventListener(type, listener));
  let captureTarget = handle;
  listen('pointerdown', event => {
    if (!isMobileEditorMode() || !card.classList.contains('mobile-bottom-sheet')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.currentTarget !== handle && event.target.closest('button, input, textarea, select, a, summary')) return;
    event.preventDefault();
    clearUiAnimation(card);
    captureTarget = event.currentTarget;
    const startedAt = performance.now();
    state.mobileSheetDrag = {
      cardId,
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastAt: startedAt,
      velocity: 0,
      delta: 0
    };
    card.classList.add('is-dragging');
    card.classList.remove('is-snapping');
    card.style.transition = 'none';
    try { captureTarget.setPointerCapture(event.pointerId); } catch {}
  });

  listen('pointermove', event => {
    const drag = state.mobileSheetDrag;
    if (!drag || drag.cardId !== cardId || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    const now = performance.now();
    const delta = Math.max(0, event.clientY - drag.startY);
    const elapsed = Math.max(1, now - drag.lastAt);
    drag.velocity = (event.clientY - drag.lastY) / elapsed;
    drag.lastY = event.clientY;
    drag.lastAt = now;
    drag.delta = delta;
    card.style.transform = `translateY(${delta}px)`;
    const backdrop = $('mobileEditorBackdrop');
    if (backdrop) backdrop.style.opacity = String(Math.max(.08, 1 - delta / 420));
  });

  const finish = event => {
    const drag = state.mobileSheetDrag;
    if (!drag || drag.cardId !== cardId || drag.pointerId !== event.pointerId) return;
    const shouldClose = drag.delta >= 110 || (drag.delta >= 45 && drag.velocity >= 0.65);
    state.mobileSheetDrag = null;
    try { captureTarget.releasePointerCapture(event.pointerId); } catch {}
    settleMobileSheet(card, shouldClose, cardId);
  };

  listen('pointerup', finish);
  listen('pointercancel', event => {
    const drag = state.mobileSheetDrag;
    if (!drag || drag.cardId !== cardId || drag.pointerId !== event.pointerId) return;
    state.mobileSheetDrag = null;
    settleMobileSheet(card, false, cardId);
  });

  handle.addEventListener('click', event => {
    if (!isMobileEditorMode() || !card.classList.contains('mobile-bottom-sheet')) return;
    // Chỉ là vùng kéo; tránh click vô tình đóng sheet.
    event.preventDefault();
  });
}


function finishBoot(message = '') {
  if (state.bootFinished) return;
  state.bootFinished = true;
  if (message && $('bootMessage')) $('bootMessage').textContent = message;
  const splash = $('bootSplash');
  document.body.classList.remove('booting');
  if (!splash) return;
  splash.classList.add('leaving');
  setTimeout(() => { splash.remove(); window.QuickJiraSeasonalScenes?.refresh(); }, 260);
}

function setBootMessage(message) {
  if ($('bootMessage')) $('bootMessage').textContent = message;
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function readThemePreference() {
  try {
    const saved = localStorage.getItem(STORAGE.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme, { persist = true } = {}) {
  const next = theme === 'dark' ? 'dark' : 'light';
  state.theme = next;
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'dark' ? '#07111f' : '#0f63e6');
  const themeBtn = $('themeBtn');
  if (themeBtn) {
    const toDark = next === 'light';
    themeBtn.setAttribute('aria-label', toDark ? 'Chuyển giao diện tối' : 'Chuyển giao diện sáng');
    themeBtn.setAttribute('title', toDark ? 'Dark mode' : 'Light mode');
  }
  if (themeBtn) themeBtn.disabled = false;
  if ($('lightThemeBtn')) $('lightThemeBtn').disabled = false;
  if ($('darkThemeBtn')) $('darkThemeBtn').disabled = false;
  if ($('themeState')) $('themeState').textContent = next === 'dark' ? 'Tối' : 'Sáng';
  $('lightThemeBtn')?.classList.toggle('active', next === 'light');
  $('darkThemeBtn')?.classList.toggle('active', next === 'dark');
  if (persist) { try { localStorage.setItem(STORAGE.theme, next); } catch {} }
  window.QuickJiraSeasonalThemes?.syncThemeColor();
}

window.addEventListener('qjl-seasonal-change', () => applyTheme(readThemePreference(), { persist: false }));

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  showToast(state.theme === 'dark' ? 'Đã bật Dark mode.' : 'Đã bật Light mode.');
}

function loadQuickData() {
  const prefs = readStorage(STORAGE.prefs, {});
  state.prefs = {
    lastProject: typeof prefs?.lastProject === 'string' ? prefs.lastProject : '',
    lastTimeSpent: typeof prefs?.lastTimeSpent === 'string' ? prefs.lastTimeSpent : ''
  };
  const recent = readStorage(STORAGE.recent, []);
  state.recentIssues = Array.isArray(recent) ? recent.slice(0, 8) : [];
  const lastLog = readStorage(STORAGE.lastLog, null);
  state.lastLog = lastLog && typeof lastLog === 'object' ? lastLog : null;
  const audit = readStorage(STORAGE.audit, []);
  state.auditHistory = Array.isArray(audit) ? audit.slice(0, 40) : [];
}

function savePrefs() {
  writeStorage(STORAGE.prefs, state.prefs);
}

function setLoggedIn(user) {
  if(bulkHelpOwner&&bulkHelpOwner!==bulkHelpAccountKey(user)){$('bulkAllocationHelpDialog').close();bulkHelpOwner='';}
  if (!user) window.QuickJiraBatch?.clearOnLogout();
  state.apiEpoch += 1;
  loginInputRevision = 0;
  rememberedLoginLoadSeq += 1;
  closeDesktopEditor();
  setCaptchaPanel(false);
  setLoginError('');
  state.invalidLoginCount = 0;
  clearLoginCooldown();
  if (state.user !== user) resetHistoryNavigation();
  state.user = user;
  window.QuickJiraCompanyCalendar?.setAccount(user);
  void window.QuickJiraPush?.setAccount(user);
  window.QuickJiraSeasonalThemes?.setAccount(user);
  window.QuickJiraSearch?.login(user);
  window.QuickJiraProjectReport?.login(user);
  void window.QuickJiraResume?.login(user);
  invalidateHistoryCache();
  invalidateDayAuditCache();
  document.body.classList.remove('single-log-open');
  $('loginCard').classList.add('hidden');
  showAnimated($('filterCard'));
  $('worklogCard').classList.add('hidden');
  showAnimated($('statusCard'));
  $('settingsBtn')?.classList.remove('hidden');
  $('plannerBtn')?.classList.remove('hidden');
  $('historyBtn')?.classList.remove('hidden');
  $('mobileTaskbar')?.classList.remove('hidden');
  document.body.classList.add('has-mobile-taskbar');
  $('userLabel').textContent = user?.displayName || user?.username || '';
  hydrateQuickInputs();
  void refreshDashboard();
  if (!state.filterLoaded && !state.filterLoading) loadFilterIssues();
  updateConnectionState();
  handleQuickLaunch();
  if(pendingPushReminderMonth)queueMicrotask(()=>openPushReminder(pendingPushReminderMonth));
}

function setLoggedOut({preserveResume=false}={}) {
  state.apiEpoch += 1;
  window.QuickJiraBusy?.clearBackground();
  state.issueLookupSeq += 1;
  state.singleCapacitySeq += 1;
  state.bulkCapacitySeq += 1;
  resetCalendarViewer();
  state.historyViewportSnapshot=null;
  clearCalendarDrafts();
  closeCalendarLog({ force: true });
  resetCalendarInteraction();
  closeMobileEditor();
  setCaptchaPanel(false);
  setLoginError('');
  closeDesktopEditor();
  $('bulkAllocationHelpDialog').close();bulkHelpOwner='';
  resetHistoryNavigation();
  state.user = null;
  window.QuickJiraCompanyCalendar?.setAccount(null);
  void window.QuickJiraPush?.setAccount(null);
  window.QuickJiraSeasonalThemes?.setAccount(null);
  window.QuickJiraSearch?.logout();
  window.QuickJiraProjectReport?.logout({preserve:preserveResume});
  window.QuickJiraResume?.logout({preserve:preserveResume});
  state.dashboardSeq += 1;
  state.dashboardDate = '';
  state.dashboardUpdated = 0;
  resetDashboardCompletion();
  $('dashboardCard').classList.add('hidden');
  setPasswordVisible(false);
  invalidateHistoryCache();
  invalidateDayAuditCache();
  document.body.classList.remove('single-log-open');
  state.filterIssues = [];
  state.filterLoaded = false;
  state.filterLoading = false;
  state.bulkMode = false;
  state.bulkSelectedKeys.clear();
  state.bulkDrafts.clear();
  $('statusCard').classList.add('hidden');
  $('settingsBtn')?.classList.add('hidden');
  $('plannerBtn')?.classList.add('hidden');
  $('historyBtn')?.classList.add('hidden');
  $('mobileTaskbar')?.classList.add('hidden');
  document.body.classList.remove('has-mobile-taskbar');
  closeAllToolOverlays({ restore: false });
  $('filterCard').classList.add('hidden');
  $('worklogCard').classList.add('hidden');
  $('bulkCard').classList.add('hidden');
  showAnimated($('loginCard'));
  $('resultCard').classList.add('hidden');
  renderFilterIssues();
  renderBulkSelection();
  updateConnectionState();
  void restoreRememberedLogin();
}

function updateConnectionState() {
  const el = $('connectionState');
  if (!el) return;
  const online = navigator.onLine;
  el.textContent = online ? 'Online' : 'Offline';
  el.classList.toggle('offline', !online);
}

function handleQuickLaunch() {
  if (state.quickHandled || !state.user) return;
  const params = new URLSearchParams(window.location.search);
  if (params.get('quick') !== '1') return;
  state.quickHandled = true;
  setTimeout(() => {
    $('filterCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => $('filterIssueSearch')?.focus(), 320);
  }, 180);
}

function isStandalonePwa() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function updatePwaUi() {
  const stateEl = $('pwaState');
  const installBtn = $('installPwaBtn');
  const help = $('pwaHelp');
  if (!stateEl || !installBtn || !help) return;
  if (isStandalonePwa()) {
    stateEl.textContent = 'Đã cài';
    stateEl.classList.add('installed');
    installBtn.textContent = 'ĐÃ CÀI TRÊN THIẾT BỊ';
    installBtn.disabled = true;
    help.textContent = 'Quick Jira Log đang chạy ở chế độ ứng dụng độc lập.';
    return;
  }
  stateEl.textContent = 'Web';
  stateEl.classList.remove('installed');
  installBtn.disabled = false;
  if (state.deferredInstallPrompt) {
    installBtn.textContent = 'CÀI ỨNG DỤNG';
    help.textContent = 'Có thể cài trực tiếp Quick Jira Log lên màn hình chính.';
  } else {
    installBtn.textContent = 'HƯỚNG DẪN CÀI';
    help.textContent = 'iPhone/iPad: Safari → Chia sẻ → Thêm vào Màn hình chính. Android: menu trình duyệt → Cài ứng dụng.';
  }
}

async function installPwa() {
  if (isStandalonePwa()) return;
  if (!state.deferredInstallPrompt) {
    updatePwaUi();
    showToast('iPhone: Safari → Chia sẻ → Thêm vào Màn hình chính.');
    return;
  }
  const prompt = state.deferredInstallPrompt;
  state.deferredInstallPrompt = null;
  await prompt.prompt();
  try { await prompt.userChoice; } catch {}
  updatePwaUi();
}

async function api(path, options = {}) {
  if(!options.worklogTransport && state.logProgress?.active && String(options.method||'GET').toUpperCase()==='POST' && /action=(?:worklog|bulk-worklog)(?:&|$)/.test(path)){
    if(!window.QuickJiraWorklogCommit)throw new Error('Chưa tải đủ ứng dụng. Hãy cập nhật trước khi logwork.');
    return window.QuickJiraWorklogCommit.execute(path,options,api);
  }
  if (state.user && /action=(?:bulk-worklog|worklog-history|calendar-history|day-audit)(?:&|$)/.test(path)) await window.QuickJiraCompanyCalendar?.ensureReady();
  const { requestId, onProgress, silentBusy = false, worklogTransport = false, ...fetchOptions } = options;
  const requestUser = state.user;
  const method = String(fetchOptions.method || 'GET').toUpperCase();
  const dedupeKey = method === 'GET' && !fetchOptions.signal ? `${state.apiEpoch}:${requestUser?.username||'anonymous'}:${method}:${path}` : '';
  if (dedupeKey && state.apiInflight.has(dedupeKey)) return state.apiInflight.get(dedupeKey);

  const preparing=worklogTransport && JSON.parse(fetchOptions.body||'{}').operationPhase==='prepare';
  const operation=window.QuickJiraOperations?.begin(path,fetchOptions,requestId);if(operation)fetchOptions.signal=operation.signal;
  const releaseBusy = silentBusy ? ()=>{} : QuickJiraBusy.begin(QuickJiraBusy.titleFor(path,method), { blocking: method !== 'GET', action: new URL(path,location.href).searchParams.get('action') });
  const run = (async () => {
    const startedAt = performance.now();
    const response = await fetch(path, {
      credentials: 'same-origin',
      cache: fetchOptions.cache || 'no-store',
      ...fetchOptions,
      headers: {
        'Content-Type': 'application/json',
        ...(requestId ? { 'X-Request-ID': requestId } : {}),
        ...(onProgress ? { Accept: 'application/x-ndjson' } : {}),
        ...(fetchOptions.headers || {})
      }
    }).catch(error => {
      if((method==='GET'||preparing)&&error.name==='AbortError'){const cancelled=new Error('Đã ngưng truy vấn.');cancelled.code='OPERATION_CANCELLED';throw cancelled;}
      if (onProgress && method !== 'GET' && !preparing) {
        const unknown = new Error('Kết nối gián đoạn; chưa xác định kết quả log. Hãy kiểm tra lịch sử trước khi gửi lại.');
        unknown.code = 'RESULT_UNKNOWN';
        window.QuickJiraOperations?.markUnknown?.();
        throw unknown;
      }
      throw error;
    });
    if(!response.headers.get('content-type')?.includes('application/x-ndjson'))releaseBusy.update?.({percent:90});
    let decoded;
    try { decoded = await consumeApiResponse(response, event=>{releaseBusy.update?.({percent:event.percent,detail:event.phase});onProgress?.(event);}); }
    catch(error) { if((method==='GET'||preparing)&&error.code==='RESULT_UNKNOWN'){error.message='Kết nối gián đoạn khi tải dữ liệu. Vui lòng tải lại.';error.code='READ_INTERRUPTED';}else if(worklogTransport&&error.code==='RESULT_UNKNOWN')window.QuickJiraOperations?.markUnknown?.();throw error; }

    let data = decoded.data;
    const resultStatus = decoded.status;
    if (requestUser && requestUser !== state.user) {
      const error = new Error('Kết quả thuộc phiên đăng nhập trước đã được bỏ qua.');
      error.code = 'STALE_SESSION'; throw error;
    }
    data = data && typeof data === 'object' ? data : { ok: false, error: 'Server trả về dữ liệu không hợp lệ.' };
    data.clientElapsedMs = Math.round(performance.now() - startedAt);
    if (resultStatus === 401) {
      setLoggedOut({preserveResume:true});
      // A streamed response has already sent its headers; clear the expired cookie separately.
      if (response.headers.get('content-type')?.includes('application/x-ndjson')) {
        void QuickJiraBusy.run('Đang cập nhật phiên Jira…',()=>fetch('/api?action=logout', { method: 'POST', credentials: 'same-origin' }),{blocking:true}).catch(() => {});
      }
    }
    if (resultStatus >= 400 || !data?.ok) {
      const error = new Error(data?.error || 'Có lỗi xảy ra.');
      error.details = data?.details;
      error.code = data?.code || '';
      error.jiraUrl = data?.jiraUrl || '';
      error.retryAfterSeconds = Number(data?.retryAfterSeconds || response.headers.get('retry-after') || 0) || 0;
      error.status = resultStatus;
      if(worklogTransport&&!preparing&&error.details?.resultUnknown)window.QuickJiraOperations?.markUnknown?.();
      throw error;
    }
    let debugPerformance = false;
    try { debugPerformance = localStorage.getItem('quick-jira-log:debug-performance') === '1'; } catch {}
    if (debugPerformance && data.performance) {
      console.debug('[Quick Jira Log performance]', path, data.performance, `${data.clientElapsedMs}ms client`);
    }
    releaseBusy.update?.({percent:100});
    return data;
  })();

  if (dedupeKey) state.apiInflight.set(dedupeKey, run);
  let succeeded=false;
  try { const result=await run;succeeded=true;return result; }
  finally { if (dedupeKey && state.apiInflight.get(dedupeKey) === run) state.apiInflight.delete(dedupeKey); releaseBusy({success:succeeded});operation?.end(); }
}

async function checkStatus() {
  setBootMessage('Đang kiểm tra phiên Jira...');
  const releaseBusy=QuickJiraBusy.begin('Đang kiểm tra phiên Jira…');
  try {
    const response = await fetch('/api?action=status', { credentials: 'same-origin', cache: 'no-store' });
    const data = await response.json();
    if (data?.authenticated) {
      setBootMessage('Phiên Jira hợp lệ · đang mở ứng dụng...');
      setLoggedIn(data.user);
    } else {
      setBootMessage('Cần đăng nhập Jira...');
      setLoggedOut();
    }
  } catch {
    setLoggedOut();
  } finally {
    finishBoot();releaseBusy();
  }
}

function setFilterUi(mode, message = '') {
  $('filterLoading').classList.toggle('hidden', mode !== 'loading');
  $('filterError').classList.toggle('hidden', mode !== 'error');
  $('filterEmpty').classList.toggle('hidden', mode !== 'empty');
  $('filterIssueList').classList.toggle('hidden', mode !== 'list');
  if (mode === 'error') $('filterError').textContent = message;
}

function filteredIssues() {
  const query = $('filterIssueSearch').value.trim().toLocaleLowerCase('vi');
  if (!query) return state.filterIssues;
  return state.filterIssues.filter(issue => {
    const text = `${issue.key} ${issue.summary} ${issue.project} ${issue.status} ${issue.issueType}`.toLocaleLowerCase('vi');
    return text.includes(query);
  });
}

function markSelectedIssue(key = '') {
  const selectedKey = String(key || '').trim().toUpperCase();
  document.querySelectorAll('#filterIssueList .issue-row').forEach(row => {
    const active = String(row.dataset.key || '').trim().toUpperCase() === selectedKey;
    row.classList.toggle('is-selected', active);
    row.setAttribute('aria-current', active ? 'true' : 'false');
  });
}

function selectIssue({ key, project, summary = '' }, { scroll = true, focusTime = true } = {}) {
  if (state.user && window.QuickJiraCompanyCalendar && !window.QuickJiraCompanyCalendar.isReady()) {
    const owner=state.user;void window.QuickJiraCompanyCalendar.ensureReady().then(()=>{if(state.user===owner)selectIssue({key,project,summary},{scroll,focusTime});}).catch(e=>showToast(e.message));return;
  }
  const normalizedKey = String(key || '').trim().toUpperCase();
  if (!normalizedKey) return;
  const normalizedProject = project || normalizedKey.split('-')[0] || state.prefs.lastProject || '';
  const requestedDate = getSessionLogDate();
  const logDate = state.calendarLogContext?.date || QuickJiraWorkHolidays.automaticDay(requestedDate);
  state.holidayShiftedFrom = !state.calendarLogContext && logDate !== requestedDate ? requestedDate : '';
  $('key').value = normalizedKey;
  $('project').value = normalizedProject;
  $('date').value = logDate;
  $('description').value = summary || '';
  for (const id of ['date', 'description', 'timeSpent']) showFieldError($(id));
  if ($('overtime')) $('overtime').checked = false;
  if ($('overtimeStart')) $('overtimeStart').value = '';
  $('calendarStartField').classList.toggle('hidden', !state.calendarLogContext);
  if (state.calendarLogContext) $('calendarStart').value = state.calendarLogContext.start;
  $('logNextBtn').classList.toggle('hidden', !!state.calendarLogContext);
  updateSingleOvertimeHint();
  $('selectedIssueKey').textContent = normalizedKey;
  $('selectedIssueProject').textContent = normalizedProject || '—';
  $('selectedIssueSummary').textContent = summary || 'Task chưa có tên công việc.';
  state.currentIssueSummary = summary || '';
  state.lastAutoIssueKey = normalizedKey;
  markSelectedIssue(normalizedKey);
  setIssueLookupState(summary ? `Tên công việc: ${summary}` : 'Task chưa có tên công việc.', 'ok');
  resetBulkState();
  $('resultCard').classList.add('hidden');
  showAnimated($('worklogCard'));
  document.body.classList.add('single-log-open');
  if (!$('timeSpent').value) $('timeSpent').value = state.prefs.lastTimeSpent || '1h';
  syncSinglePresetState();
  updateSingleCapacity();
  void loadSingleCapacity();
  const openedAsSheet = openMobileEditor('worklogCard');
  const openedAsDesktopModal = openDesktopEditor('worklogCard');
  if (scroll && !openedAsSheet && !openedAsDesktopModal) $('worklogCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (focusTime) setTimeout(() => $('timeSpent').focus({ preventScroll: openedAsSheet || openedAsDesktopModal }), 260);
}
function toggleBulkIssue(issue) {
  const key = String(issue?.key || '').trim().toUpperCase();
  if (!key) return;
  if (state.bulkSelectedKeys.has(key)) {
    state.bulkSelectedKeys.delete(key);
    state.bulkDrafts.delete(key);
  } else {
    if (state.bulkSelectedKeys.size >= 20) {
      showToast('Mỗi lần Bulk Logwork tối đa 20 issue.');
      return;
    }
    state.bulkSelectedKeys.add(key);
    state.bulkDrafts.set(key, {
      key,
      project: issue.project || key.split('-')[0] || '',
      summary: issue.summary || '',
      created: issue.created || '',
      issueId: issue.id || '',
      timeSpent: '1h',
      description: issue.summary || '',
      overtime: false
    });
  }
  renderFilterIssues();
  renderBulkSelection();
}

function applyIssueListViewport(list, itemCount) {
  list.classList.toggle('is-scrollable', itemCount > 5);
  list.style.maxHeight = '';
  list.style.overflowY = '';
  if (itemCount <= 5) return;

  requestAnimationFrame(() => {
    const rows = [...list.querySelectorAll('.issue-row')].slice(0, 5);
    if (!rows.length) return;
    const styles = getComputedStyle(list);
    const gap = Number.parseFloat(styles.rowGap || styles.gap || '0') || 0;
    const visibleHeight = rows.reduce((sum, row) => sum + row.getBoundingClientRect().height, 0) + gap * Math.max(0, rows.length - 1) + 2;
    list.style.maxHeight = `${Math.ceil(visibleHeight)}px`;
    list.style.overflowY = 'auto';
  });
}

function renderFilterIssues() {
  const list = $('filterIssueList');
  const issues = filteredIssues();
  $('filterCount').textContent = state.filterLoaded
    ? (issues.length === state.filterIssues.length ? String(issues.length) : `${issues.length}/${state.filterIssues.length}`)
    : '0';
  if ($('logAllBtn')) $('logAllBtn').disabled = !state.filterLoaded || state.filterIssues.length === 0;

  if (!state.filterLoaded) {
    list.innerHTML = '';
    return;
  }
  if (!issues.length) {
    list.innerHTML = '';
    setFilterUi('empty');
    return;
  }

  list.innerHTML = issues.map(issue => {
    return `
      <button class="issue-row${String($('key')?.value || '').toUpperCase() === String(issue.key || '').toUpperCase() ? ' is-selected' : ''}" type="button" data-key="${escapeHtml(issue.key)}" data-project="${escapeHtml(issue.project)}" data-summary="${escapeHtml(issue.summary || '')}">
        <div class="issue-main">
          <div class="issue-key-line"><strong>${window.QuickJiraIssueIcons?.html(issue)||''}${escapeHtml(issue.key)}</strong>${issue.status ? `<span class="status-pill">${escapeHtml(issue.status)}</span>` : ''}</div>
          <div class="issue-summary">${escapeHtml(issue.summary || 'Chưa có tên công việc')}</div>
          <div class="issue-meta">${escapeHtml([issue.project, issue.issueType, issue.priority].filter(Boolean).join(' · '))}</div>
        </div>
        <span class="issue-chevron" aria-hidden="true">›</span>
      </button>`;
  }).join('');
  setFilterUi('list');
  applyIssueListViewport(list, issues.length);

  list.querySelectorAll('.issue-row').forEach(button => {
    button.addEventListener('click', () => {
      const issue = {
        key: button.dataset.key || '',
        project: button.dataset.project || '',
        summary: button.dataset.summary || ''
      };
      selectIssue(issue);
    });
  });
}

async function loadFilterIssues({ quiet = false } = {}) {
  if (!state.user || state.filterLoading) return;
  const filterUser = state.user;
  state.filterLoading = true;
  const btn = $('refreshFilterBtn');
  btn.disabled = true;
  btn.classList.add('spinning');
  if (!quiet) setFilterUi('loading');

  let refreshed=false;
  try {
    const paint = event => {
      if (state.user !== filterUser) return;
      const percent=Math.max(0,Math.min(100,Math.round(Number(event.percent)||0)));
      $('filterLoadProgress').hidden=false;
      $('filterLoadPercent').textContent=percent+'%';
      $('filterLoadPhase').textContent=event.phase||'Đang cập nhật Sub-task…';
      $('filterLoadBar').style.width=percent+'%';
      $('filterLoadMeter').setAttribute('aria-valuenow',String(percent));
    };
    paint({percent:0,phase:'Đang cập nhật Sub-task…'});
    const data = await api('/api?action=subtasks', { method: 'GET', cache: 'no-store', onProgress:paint });
    paint({percent:100,phase:'✓ Đã cập nhật Sub-task'});refreshed=true;
    if (state.user !== filterUser) return;
    state.filterIssues = Array.isArray(data.issues) ? data.issues : [];
    state.filterLoaded = true;
    $('filterName').textContent = 'Tự động theo tài khoản hiện tại';
    renderFilterIssues();
    if (data.truncated) showToast(`Có ${data.total} Sub-task phù hợp, app đang hiển thị ${data.count} mục đầu.`);
  } catch (error) {
    if (state.user !== filterUser) return;
    if (state.filterLoaded) { renderFilterIssues(); showToast('Chưa cập nhật được Sub-task. Danh sách trước đó được giữ lại. '+error.message); }
    else { state.filterIssues = []; $('filterCount').textContent = '0'; setFilterUi('error', error.message); }
  } finally {
    if (state.user !== filterUser) return;
    state.filterLoading = false;
    $('filterLoadProgress').hidden=true;
    btn.disabled = false;
    btn.classList.remove('spinning');
    if (state.calendarLogContext && !$('calendarTaskPicker').classList.contains('hidden')) {
      if (state.filterLoaded) renderCalendarPicker(); else $('calendarTaskState').textContent = $('filterError').textContent || 'Không tải được Sub-task. Bấm ↻ để thử lại.';
    }
  }
}

function setIssueLookupState(message = '', mode = '') {
  const el = $('issueLookupState');
  el.textContent = message;
  el.className = `field-help${mode ? ` ${mode}` : ''}`;
}

function validIssueKey(value) {
  return /^[A-Z][A-Z0-9_]*-\d+$/.test(String(value || '').trim().toUpperCase());
}

async function loadIssueByKey(rawKey, { preserveDescription = false } = {}) {
  const key = String(rawKey || '').trim().toUpperCase();
  if (!validIssueKey(key) || !state.user) {
    setIssueLookupState('');
    return;
  }

  const seq = ++state.issueLookupSeq;
  setIssueLookupState('Đang lấy tên công việc từ Jira…', 'loading');
  try {
    const data = await api(`/api?action=issue-info&key=${encodeURIComponent(key)}`, { method: 'GET', cache: 'no-store' });
    if (seq !== state.issueLookupSeq) return;
    if ($('key').value.trim().toUpperCase() !== key) return;

    const issue = data.issue || {};
    $('key').value = issue.key || key;
    $('project').value = issue.project || key.split('-')[0] || state.prefs.lastProject || '';
    state.currentIssueSummary = issue.summary || '';
    if (!preserveDescription) $('description').value = issue.summary || '';
    state.lastAutoIssueKey = key;
    setIssueLookupState(issue.summary ? `Tên công việc: ${issue.summary}` : 'Task chưa có tên công việc.', 'ok');
    return issue;
  } catch (error) {
    if (seq !== state.issueLookupSeq) return;
    setIssueLookupState(error.message, 'error');
    throw error;
  }
}

function addRecentIssue(issue) {
  const key = String(issue?.key || '').trim().toUpperCase();
  if (!key) return;
  const entry = {
    key,
    project: String(issue?.project || key.split('-')[0] || ''),
    summary: String(issue?.summary || ''),
    usedAt: new Date().toISOString()
  };
  state.recentIssues = [entry, ...state.recentIssues.filter(x => String(x?.key || '').toUpperCase() !== key)].slice(0, 8);
  writeStorage(STORAGE.recent, state.recentIssues);
  renderRecentIssues();
}

function updateQuickPanelVisibility() {}

function renderRecentIssues() {}
function setLastLog(payload, issueSummary = '') {
  state.lastLog = {
    key: payload.key,
    project: payload.project,
    timeSpent: payload.timeSpent,
    description: payload.description,
    summary: issueSummary || state.currentIssueSummary || payload.description,
    loggedAt: new Date().toISOString()
  };
  writeStorage(STORAGE.lastLog, state.lastLog);
  updateQuickPanelVisibility();
}

function applyLastLog() {
  const key = String(state.lastLog?.key || '').toUpperCase();
  const issue = state.filterIssues.find(item => String(item.key || '').toUpperCase() === key);
  if (!issue) {
    showToast('Sub-task gần nhất không còn trong danh sách chưa logwork.');
    return;
  }
  selectIssue(issue);
}
function hydrateQuickInputs() {
  const sessionDate = getSessionLogDate();
  $('date').value = sessionDate;
  $('bulkDate').value = sessionDate;
  if (!$('timeSpent').value) $('timeSpent').value = state.prefs.lastTimeSpent || '1h';
  syncSinglePresetState();
  renderAuditHistory();
}
function lockOverlayBody() {
  if (document.body.classList.contains('settings-open')) return;
  state.settingsScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  document.body.style.top = `-${state.settingsScrollY}px`;
  document.body.classList.add('settings-open');
  document.documentElement.classList.add('settings-open-root');
}

function unlockOverlayBody() {
  if (!document.body.classList.contains('settings-open') || window.QuickJiraStatsScroll?.locked) return;
  const overlays = ['settingsOverlay', 'plannerOverlay', 'historyOverlay']
    .map(id => $(id))
    .filter(Boolean);
  if (overlays.some(overlay => !overlay.classList.contains('hidden'))) return;
  document.body.classList.remove('settings-open');
  document.documentElement.classList.remove('settings-open-root');
  document.body.style.top = '';
  window.scrollTo(0, state.settingsScrollY || 0);
}

function closeOverlay(id, { restore = true } = {}) {
  const overlay = $(id);
  if (!overlay || overlay.classList.contains('hidden')) return;
  if (id === 'plannerOverlay') closeSummaryDetail({restoreFocus:false});
  if (id === 'historyOverlay') rememberHistoryNavigation();
  overlay.setAttribute('aria-hidden', 'true');
  hideAnimated(overlay, () => {
    if (restore) unlockOverlayBody();
  });
}

function closeAllToolOverlays({ restore = true } = {}) {
  closeCalendarZoom(false);
  closeCorrection({ restoreFocus: false, immediate: true });
  closeOverlay('plannerOverlay', { restore: false });
  closeOverlay('historyOverlay', { restore: false });
  if (restore) setTimeout(unlockOverlayBody, reduceMotionEnabled() ? 0 : UI_MOTION_MS + 10);
}

function openOverlay(id, focusId) {
  const overlay = $(id);
  if (!overlay || overlay.getAttribute('aria-hidden') === 'false') return;
  closeOverlay('settingsOverlay', { restore: false });
  closeAllToolOverlays({ restore: false });
  lockOverlayBody();
  overlay.setAttribute('aria-hidden', 'false');
  showAnimated(overlay);
  requestAnimationFrame(() => $(focusId)?.focus({ preventScroll: true }));
}

function openSettings() {
  void window.QuickJiraCompanyCalendar?.refresh().catch(()=>{});
  renderAuditHistory();
  updatePwaUi();
  openOverlay('settingsOverlay', 'closeSettingsBtn');
  resetSettingsScroll();
}

function resetSettingsScroll() {
  const sheet = $('settingsOverlay')?.querySelector('.settings-sheet');
  if (sheet) { sheet.scrollTop = 0; sheet.scrollLeft = 0; }
}

function closeSettings() {
  closeOverlay('settingsOverlay');
}

function openPlanner() {
  state.summary.date ||= vietnamToday();
  $('summaryDate').value = state.summary.date;
  openOverlay('plannerOverlay', 'closePlannerBtn');
  void loadSummary();
}

function closePlanner() {
  closeOverlay('plannerOverlay');
}

function summaryRange() {
  const date = state.summary.date || vietnamToday();
  return state.summary.mode === 'year' ? QuickJiraUi.yearRange(date) : state.summary.mode === 'month' ? QuickJiraUi.monthRange(date) : QuickJiraUi.weekRange(date);
}

function summaryDuration(seconds) {
  if (!seconds) return '0h';
  const value = Math.max(0, Math.round(seconds));
  return [Math.floor(value / 3600) ? `${Math.floor(value / 3600)}h` : '', Math.floor(value % 3600 / 60) ? `${Math.floor(value % 3600 / 60)}m` : '', value % 60 ? `${value % 60}s` : ''].filter(Boolean).join(' ');
}

function summaryDateLabel(date) { return date.split('-').reverse().join('/'); }

async function loadSummary({ force = false, retryFailed = false } = {}) {
  if (!state.user) return;
  const summary=state.summary,sequence=++summary.seq,user=state.user,range=summaryRange();
  const retainDetail=$('summaryDetail').open&&summary.loaded;
  const annual=summary.mode==='year',parts=annual?QuickJiraSummary.monthChunks(range):QuickJiraSummary.chunks(range);
  const scope=[summary.mode,range.start,range.end,state.historyRevision].join('|');
  let attempt=summary.readAttempt;
  if((force&&!retryFailed)||!attempt||attempt.owner!==user||attempt.scope!==scope||(!retryFailed&&Date.now()-attempt.created>120000))attempt={owner:user,scope,pages:new Map(),created:Date.now()};
  attempt.readers ||= new Map();
  attempt.shared ||= window.QuickJiraSummaryReader.shared();
  summary.readAttempt=attempt;
  const pending=parts.filter(part=>{const page=attempt.pages.get(part.start);return !page||page.error||QuickJiraSummary.pageQuality(page.data).retry;});
  summary.loading=true;if(!retainDetail){summary.loaded=false;summary.items=[];}
  summary.error='';summary.partial=false;summary.qualityIssues=[];
  summary.readNote='';
  summary.parts=parts.length;summary.completed=parts.length-pending.length;summary.progress=0;
  $('summaryDetailStatus').textContent=retainDetail?'Đang cập nhật dữ liệu từ Jira…':'';
  renderSummary();
  let cursor=0;
  try{
    await window.QuickJiraCompanyCalendar?.ensureReady();
    await Promise.all(Array.from({length:Math.min(2,pending.length)},async()=>{
      while(cursor<pending.length){
        if(sequence!==summary.seq||user!==state.user)return;
        const part=pending[cursor++];
        try{
          const reader=window.QuickJiraSummaryReader;
          let saved=attempt.readers.get(part.start);
          if(!saved){saved=reader.create(part);attempt.readers.set(part.start,saved);}
          const data=await reader.read(saved,{
            api,shared:attempt.shared,active:()=>sequence===summary.seq&&user===state.user,
            today:vietnamToday(),retryWarnings:retryFailed,
            note:(range,phase,extra)=>{
              if(sequence!==summary.seq||user!==state.user)return;
              summary.readNote=summaryDateLabel(range.start)+' – '+summaryDateLabel(range.end)+' · '+
                (phase==='timesheet'?'Đang đọc timesheet':phase==='logs'?'Đang đọc '+extra.key+' · trang '+(Math.floor(Number(extra.startAt)/Number(extra.pageSize))+1):'Đang tìm task · đã đọc '+extra.startAt);
              renderSummaryLoading();
            }
          });
          if(sequence!==summary.seq||user!==state.user)return;
          attempt.pages.set(part.start,{part,data});
        }catch(error){
          if(sequence!==summary.seq||user!==state.user)return;
          if(error.status===401)throw error;
          attempt.pages.set(part.start,{part,error:error.message||'Không đọc được dữ liệu Jira.'});
        }
        summary.completed++;summary.progress=Math.min(99,Math.round(summary.completed/parts.length*100));renderSummary();
      }
    }));
    if(sequence!==summary.seq||user!==state.user)return;
    const collected=[];
    for(const part of parts){
      const page=attempt.pages.get(part.start);
      if(!page||page.error){summary.qualityIssues.push({kind:'request',blocking:true,part,message:page?.error||'Chưa nhận được dữ liệu.'});continue;}
      collected.push(...(page.data.items||[]));
      summary.qualityIssues.push(...QuickJiraSummary.pageQuality(page.data).issues.map(issue=>({...issue,part})));
    }
    summary.partial=summary.qualityIssues.some(x=>x.blocking);
    summary.typeNotice=summary.qualityIssues.some(x=>['metadata','type'].includes(x.kind))?'Một số task chưa đọc được thông tin phân loại, giữ trong nhóm Chưa xác định.':'';
    summary.items=QuickJiraSummary.uniqueItems(collected,range);
    summary.loaded=!summary.partial;summary.progress=summary.partial?99:100;
    summary.performance=attempt.shared.metrics;
    summary.updated=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(new Date());
  }catch(error){
    if(sequence!==summary.seq||user!==state.user)return;
    summary.seq++;summary.error=error.message||'Không tải được tổng hợp.';
  }finally{
    if(user===state.user&&(sequence===summary.seq||(sequence+1===summary.seq&&summary.error))){
      summary.loading=false;renderSummary();
    }
  }
}
function renderSummaryProblems(){
  const summary=state.summary,issues=summary.qualityIssues||[],box=$('summaryProblems');
  box.hidden=summary.loading||!issues.length;
  if(box.hidden)return;
  const label=issue=>({
    request:'Không đọc được khoảng ngày này từ Jira. '+(issue.message||''),
    worklogs:'Không đọc được worklog của '+issue.count+' task'+(issue.keys?.length?' ('+issue.keys.slice(0,8).join(', ')+(issue.keys.length>8?'…':'')+')':'')+'. Chưa xác định được số giờ thiếu.',
    limit:'Chưa đọc hết các trang kết quả. Bấm tải lại để tiếp tục phần còn lại.',
    metadata:'Chưa đọc đủ thông tin phân loại'+(issue.count?' của '+issue.count+' task':'')+'. Tổng giờ vẫn được giữ.',
    type:'Có '+issue.count+' worklog chưa xác định Sub-task Type. Tổng giờ vẫn được giữ.',
    overtime:'Có '+issue.count+' worklog chưa xác minh Overtime. Giữ trong phần Chưa xác định OT.'
  })[issue.kind];
  $('summaryProblemList').innerHTML=issues.map(issue=>'<li><strong>'+escapeHtml(summaryDateLabel(issue.part.start)+' – '+summaryDateLabel(issue.part.end))+'</strong><span>'+escapeHtml(label(issue))+'</span></li>').join('');
  $('summaryProblemTitle').textContent=summary.partial?'Chưa tải đủ worklog để tính tổng':'Đã tải giờ, còn thông tin chưa xác minh';
  $('summaryRetryPartsBtn').textContent='Tải lại phần gặp lỗi';
}
let summaryLoadingTimer;
function renderSummaryLoading() {
  clearTimeout(summaryLoadingTimer);
  const s=state.summary,box=$('summaryLoading'),meter=$('summaryLoadingMeter');
  const complete=!s.loading&&s.loaded&&!s.error&&!s.partial&&s.progress===100;
  box.hidden=!s.loading&&!complete;
  if(box.hidden)return;
  const value=complete?100:Math.min(99,s.progress||0);
  meter.setAttribute('aria-valuenow',String(value));
  $('summaryLoadingBar').style.width=value+'%';
  $('summaryLoadingPercent').textContent=value+'%';
  $('summaryLoadingTitle').textContent=complete?'Đã tải đầy đủ worklog':s.completed===s.parts?'Đang kiểm tra và tổng hợp kết quả…':'Đang tổng hợp từ Jira…';
  $('summaryLoadingNote').textContent=complete?(s.qualityIssues?.length?'Có thông tin chưa xác minh, xem lưu ý bên dưới.':'Kết quả đã sẵn sàng.'):(s.mode==='year'?('Đã tải '+s.completed+'/'+s.parts+' tháng'):('Đã tải '+s.completed+'/'+s.parts+' phần'))+' · '+(s.readNote||'Kết quả sẽ hiển thị khi tải đầy đủ.');
  box.classList.toggle('is-complete',complete);
  if(complete){const seq=s.seq;summaryLoadingTimer=setTimeout(()=>{if(seq===state.summary.seq&&!state.summary.loading){box.hidden=true;state.summary.progress=null;}},900);}
}

function renderSummary() {
  const summary = state.summary, range = summaryRange();
  renderSummaryLoading();
  renderSummaryProblems();
  $('summaryDate').value = summary.date;
  $('summaryWeekBtn').setAttribute('aria-pressed', String(summary.mode === 'week'));
  $('summaryMonthBtn').setAttribute('aria-pressed', String(summary.mode === 'month'));
  $('summaryYearBtn').setAttribute('aria-pressed', String(summary.mode === 'year'));
  $('summaryRangeLabel').textContent = `${summary.mode === 'week' ? 'Tuần' : summary.mode === 'year' ? 'Năm' : 'Tháng'} · ${summaryDateLabel(range.start)} – ${summaryDateLabel(range.end)} · Giờ Việt Nam`;
  $('summaryRefreshBtn').disabled = summary.loading;
  $('summaryProject').disabled = summary.loading || !summary.loaded;
  $('summaryContent').classList.toggle('hidden', summary.loading || !summary.loaded || !!summary.error || summary.partial);
  $('plannerOverlay').querySelector('.summary-body').setAttribute('aria-busy', String(summary.loading));
  const status = $('summaryState');
  status.classList.toggle('is-warning', !!summary.error || summary.partial);
  status.dataset.reportState = summary.loading ? 'loading' : summary.error ? 'error' : summary.partial ? 'partial' : '';
  if (summary.loading) { status.textContent = ''; return; }
  if(!summary.loading)$('summaryDetailStatus').textContent=summary.error||summary.partial?'Chưa cập nhật đầy đủ. Đang hiển thị chi tiết của lần tải trước.':'';
  if (summary.error) { status.textContent = `Lỗi tải · ${summary.error} Bấm ↻ để thử lại.`; return; }
  if (summary.partial) { status.textContent = 'Chưa tải đủ worklog từ Jira. Xem nguyên nhân bên dưới và bấm Tải lại phần gặp lỗi.'; return; }
  if (!summary.loaded) { status.textContent = ''; return; }
  const all = QuickJiraSummary.aggregate(summary.items, range, '', vietnamToday());
  if (summary.project && !all.availableProjects.includes(summary.project)) summary.project = '';
  const data = QuickJiraSummary.aggregate(summary.items, range, summary.project, vietnamToday());
  $('summaryProject').innerHTML = `<option value="">Tất cả</option>${all.availableProjects.map(project => `<option value="${escapeHtml(project)}">${escapeHtml(project)}</option>`).join('')}`;
  $('summaryProject').value = summary.project;
  if (!summary.partial && !data.items.length) status.dataset.reportState = 'empty';
  status.textContent = summary.loading ? 'Đang tải '+summary.completed+'/'+summary.parts+' phần · Dữ liệu tạm tính, đang tiếp tục tổng hợp…' : summary.partial ? 'Dữ liệu tạm tính · Một số worklog chưa tải đủ. Bấm ↻ để tải lại.'
    : !data.items.length ? 'Chưa có worklog trong kỳ đã chọn.'
      : `Cập nhật ${summary.updated} · ${data.items.length} worklog · Bấm biểu đồ để xem chi tiết`;
  const fmt = summaryDuration;
  const unclassified = data.unknown > 0;
  $('summaryRegular').textContent = unclassified ? (data.regular ? `≥ ${fmt(data.regular)}` : '—') : fmt(data.regular);
  $('summaryOvertime').textContent = unclassified ? (data.overtime ? `≥ ${fmt(data.overtime)}` : '—') : fmt(data.overtime);
  $('summaryTotal').textContent = fmt(data.total);
  $('summaryRegularHint').textContent = summary.project ? summary.project : 'Tất cả dự án';
  $('summaryTotalHint').textContent = unclassified ? 'Gồm phần Chưa xác định OT' : 'Giờ thường + Overtime';
  $('summaryUnknown').classList.toggle('hidden', !unclassified);
  $('summaryUnknown').textContent = unclassified ? `${fmt(data.unknown)} Chưa xác định OT. Chỉ cộng vào tổng giờ, không tự quy thành giờ thường hoặc Overtime.` : '';
  $('summaryGoalText').textContent = `${fmt(all.credited)} / ${fmt(all.target)} · ${Math.floor(all.percent)}%`;
  $('summaryGoalBar').style.width = `${all.percent}%`;
  $('summaryGoalMeter').setAttribute('aria-valuenow', String(Math.floor(all.percent)));
  $('summaryGoalMeter').classList.toggle('is-complete', all.remaining === 0 && !all.unknown && !summary.partial && !summary.loading);
  $('summaryGoalHint').textContent = `${summary.loading || all.unknown || summary.partial ? 'Tạm tính · ' : ''}${all.remaining ? `Còn ${fmt(all.remaining)} giờ thường để đủ mục tiêu kỳ.` : 'Đã đủ mục tiêu giờ thường.'} 8h/ngày làm việc theo lịch công ty; chưa trừ nghỉ phép cá nhân. OT không bù giờ thường.${summary.project ? ' Bộ lọc dự án không thay đổi mục tiêu cá nhân.' : ''}`;
  const projectDenominator = data.total || 1;
  const projectPercent = seconds => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(seconds / projectDenominator * 100);
  $('summaryProjects').innerHTML = data.projects.length ? data.projects.map((row, index) => `<button type="button" class="summary-chart-row${summary.detail?.kind === 'project' && summary.detail.id === row.id ? ' is-selected' : ''}" data-summary-project="${index}" aria-label="Xem worklog dự án ${escapeHtml(row.name)}, ${escapeHtml(fmt(row.total))}, ${projectPercent(row.total)}% tổng giờ"><span class="summary-row-title"><strong>${escapeHtml(row.name)}</strong><b>${escapeHtml(fmt(row.total))} <span aria-hidden="true">›</span></b></span><span class="summary-stacked" aria-hidden="true"><i class="regular" style="width:${row.regular / projectDenominator * 100}%"></i><i class="ot" style="width:${row.overtime / projectDenominator * 100}%"></i><i class="unknown" style="width:${row.unknown / projectDenominator * 100}%"></i></span><small>${projectPercent(row.total)}% tổng giờ</small></button>`).join('') : '<p class="summary-empty">Chưa có worklog trong kỳ này.</p>';
  $('summaryTypeNotice').textContent = summary.typeNotice || 'Theo trường Sub-task Type trên Jira · Cộng giờ worklog trong kỳ';
  $('summaryTypeNotice').classList.toggle('is-warning', !!summary.typeNotice);
  const colors = ['#8b7de0', '#42a694', '#d17ba1', '#6488be', '#bb8b62', '#7d96a4'];
  $('summaryTypes').innerHTML = data.types.length ? data.types.map((row, index) => `<button type="button" class="summary-chart-row${summary.detail?.kind === 'type' && summary.detail.id === row.id ? ' is-selected' : ''}" data-summary-type="${index}" aria-label="Xem worklog loại ${escapeHtml(row.name)}, ${escapeHtml(fmt(row.total))}"><span class="summary-row-title"><strong>${escapeHtml(row.name)}</strong><b>${escapeHtml(fmt(row.total))} <span aria-hidden="true">›</span></b></span><span class="summary-type-track" aria-hidden="true"><i style="width:${data.total ? row.total / data.total * 100 : 0}%;background:${colors[index % colors.length]}"></i></span><small>${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(data.total ? row.total / data.total * 100 : 0)}% tổng giờ${row.id === 'other' ? ' · Issue không phải sub-task' : row.id === 'unknown' ? ' · Chưa đọc được Sub-task Type' : row.id === 'unassigned' ? ' · Chưa chọn giá trị trên Jira' : ''}</small></button>`).join('') : '<p class="summary-empty">Chưa có dữ liệu phân loại.</p>';
  $('summaryProjects').querySelectorAll('[data-summary-project]').forEach(button => button.addEventListener('click', () => showSummaryDetail('project', data.projects[Number(button.dataset.summaryProject)])));
  $('summaryTypes').querySelectorAll('[data-summary-type]').forEach(button => button.addEventListener('click', () => showSummaryDetail('type', data.types[Number(button.dataset.summaryType)])));
  const deficit = all.deficits[0];
  const showDeficit = !!deficit && !summary.partial && !summary.loading && !all.unknown;
  $('summaryDeficit').classList.toggle('hidden', !showDeficit);
  $('summaryDeficit').innerHTML = showDeficit ? `<span><strong>${escapeHtml(summaryDateLabel(deficit.date))}</strong> chưa đủ ${escapeHtml(fmt(deficit.seconds))} giờ thường${all.deficits.length > 1 ? ` · ${all.deficits.length} ngày chưa đủ trong kỳ tính đến hôm nay` : ''}.</span><button type="button" class="soft-btn" id="summaryOpenCalendarBtn">Mở lịch</button>` : '';
  $('summaryOpenCalendarBtn')?.addEventListener('click', () => {
    openHistory();
    $('historyDate').value = deficit.date;
    void loadWorklogHistory({ quiet: true });
  });
  renderSummaryDetail(data);
}

let summaryDetailOrigin=null;
let summaryDistribution='project';
function selectSummaryDistribution(kind,{focus=false}={}) {
  summaryDistribution=kind==='type'?'type':'project';
  for(const [value,id,panel] of [['project','summaryProjectTab','summaryProjectPanel'],['type','summaryTypeTab','summaryTypePanel']]) {
    const selected=value===summaryDistribution,tab=$(id);
    tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;$(panel).hidden=!selected;
    if(selected&&focus)tab.focus({preventScroll:true});
  }
}
function showSummaryDetail(kind, row) {
  const dialog=$('summaryDetail'),planner=$('plannerOverlay'),body=planner.querySelector('.summary-body');
  if(dialog.open)return;
  summaryDetailOrigin={kind,id:row.id,source:document.activeElement,top:body.scrollTop,left:body.scrollLeft,inert:planner.inert};
  state.summary.detail={kind,id:row.id,name:row.name};
  renderSummaryDetail(QuickJiraSummary.aggregate(state.summary.items,summaryRange(),state.summary.project,vietnamToday()));
  planner.classList.add('has-summary-detail');planner.inert=true;
  dialog.showModal();$('summaryDetailBody').scrollTop=0;$('summaryCloseDetailBtn').focus({preventScroll:true});
}
function closeSummaryDetail({restoreFocus=true}={}) {
  const dialog=$('summaryDetail'),origin=summaryDetailOrigin;summaryDetailOrigin=null;state.summary.detail=null;
  const planner=$('plannerOverlay');planner.inert=origin?.inert??false;planner.classList.remove('has-summary-detail');
  if(dialog.open)dialog.close();
  if(!origin)return;
  const body=planner.querySelector('.summary-body');body.scrollTop=origin.top;body.scrollLeft=origin.left;
  if(restoreFocus)requestAnimationFrame(()=>{
    if(dialog.open||planner.getAttribute('aria-hidden')!=='false')return;
    const data=QuickJiraSummary.aggregate(state.summary.items,summaryRange(),state.summary.project,vietnamToday());
    const rows=origin.kind==='project'?data.projects:data.types,index=rows.findIndex(row=>row.id===origin.id);
    const source=origin.source?.isConnected?origin.source:$(origin.kind==='project'?'summaryProjects':'summaryTypes').querySelector(`[data-summary-${origin.kind}="${index}"]`);
    (source||$('closePlannerBtn')).focus({preventScroll:true});body.scrollTop=origin.top;body.scrollLeft=origin.left;
  });
}

function renderSummaryDetail(data) {
  const detail = state.summary.detail;
  const items = detail ? data.items.filter(item => detail.kind === 'project' ? (item.project || item.key.split('-')[0]) === detail.id : QuickJiraSummary.typeOf(item).id === detail.id).sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start)) : [];
  if (!detail) { if($('summaryDetail').open)closeSummaryDetail({restoreFocus:false});return; }
  const scroll=$('summaryDetailBody').scrollTop;
  $('summaryDetailRange').textContent=$('summaryRangeLabel').textContent;
  $('summaryDetailTitle').textContent = `${detail.kind === 'project' ? 'Dự án' : 'Sub-task Type'} · ${detail.name}`;
  $('summaryDetailMeta').textContent = `${items.length} worklog · ${summaryDuration(items.reduce((sum, item) => sum + Number(item.timeSpentSeconds ?? item.minutes * 60), 0))}${state.summary.project ? ` · ${state.summary.project}` : ''}`;
  $('summaryDetailList').innerHTML = items.length ? items.map((item, index) => `<button type="button" class="summary-worklog" data-summary-key="${escapeHtml(item.key)}" data-summary-id="${escapeHtml(item.id)}" data-summary-log="${index}"><span class="summary-log-date">${escapeHtml(summaryDateLabel(item.date))}<small>${escapeHtml(item.start)}–${escapeHtml(item.end)}</small></span><span class="summary-log-copy"><strong>${window.QuickJiraIssueIcons?.html(item)||''}${escapeHtml(item.key)}</strong><span>${escapeHtml(item.summary || item.description || 'Không có mô tả')}</span></span><span class="summary-log-hours"><strong>${escapeHtml(summaryDuration(Number(item.timeSpentSeconds ?? item.minutes * 60)))}</strong>${QuickJiraSummary.classification(item) === 'overtime' ? '<small class="summary-ot-badge">OT</small>' : QuickJiraSummary.classification(item) === 'unknown' ? '<small>Chưa rõ OT</small>' : ''}</span><span aria-hidden="true">›</span></button>`).join('') : '<p class="summary-empty">Không có worklog phù hợp bộ lọc.</p>';
  $('summaryDetailBody').scrollTop=scroll;
  $('summaryDetailList').querySelectorAll('[data-summary-log]').forEach(button => button.addEventListener('click', () => openCorrection(items[Number(button.dataset.summaryLog)])));
}

function changeSummaryPeriod(mode, delta) {
  if (mode) state.summary.mode = mode;
  if (delta !== undefined) state.summary.date = delta === 0 ? vietnamToday() : state.summary.mode === 'week' ? QuickJiraUi.shiftDate(state.summary.date, delta * 7) : QuickJiraUi.shiftMonth(state.summary.date, delta * (state.summary.mode === 'year' ? 12 : 1));
  state.summary.detail = null;
  void loadSummary();
}

$('summaryRefreshBtn').addEventListener('click', () => { void loadSummary({ force: true }); });
$('summaryRetryPartsBtn').addEventListener('click',()=>{void loadSummary({retryFailed:true});});
$('summaryWeekBtn').addEventListener('click', () => changeSummaryPeriod('week'));
$('summaryMonthBtn').addEventListener('click', () => changeSummaryPeriod('month'));
$('summaryYearBtn').addEventListener('click', () => changeSummaryPeriod('year'));
$('summaryPrevBtn').addEventListener('click', () => changeSummaryPeriod(null, -1));
$('summaryNextBtn').addEventListener('click', () => changeSummaryPeriod(null, 1));
$('summaryTodayBtn').addEventListener('click', () => changeSummaryPeriod(null, 0));
$('summaryDate').addEventListener('change', () => {
  if (!QuickJiraUi.validDate($('summaryDate').value)) { $('summaryDate').value = state.summary.date; return; }
  state.summary.date = $('summaryDate').value;
  state.summary.detail = null;
  void loadSummary();
});
$('summaryProject').addEventListener('change', () => { state.summary.project = $('summaryProject').value; state.summary.detail = null; renderSummary(); });
$('summaryCloseDetailBtn').addEventListener('click',()=>closeSummaryDetail());
$('summaryDetail').addEventListener('cancel',event=>event.preventDefault());
for(const [kind,id] of [['project','summaryProjectTab'],['type','summaryTypeTab']]) {
  $(id).addEventListener('click',()=>selectSummaryDistribution(kind));
  $(id).addEventListener('keydown',event=>{
    if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault();selectSummaryDistribution(event.key==='Home'?'project':event.key==='End'?'type':summaryDistribution==='project'?'type':'project',{focus:true});
    }
  });
}
selectSummaryDistribution('project');

function resetProjectPalette() {
  state.previousProjectPalette = { ...state.previousProjectPalette, ...state.projectPalette };
  state.projectPalette = {};
}

let historyNavigation = null;

function resetHistoryNavigation() {
  historyNavigation = null;
  state.historyView = 'calendar';
  state.calendarMode = 'week';
  state.historyScrollScope = '';
  state.historyViewportSnapshot = null;
  $('historyDate').value = vietnamToday();
  $('historyKey').value = '';
}

function rememberHistoryNavigation() {
  if (!state.user || $('historyOverlay').getAttribute('aria-hidden') !== 'false' || window.QuickJiraBatch?.active) return;
  const results = $('historyResults');
  const week = $('weeklyCalendar').querySelector('.weekly-scroll');
  historyNavigation = {
    date: $('historyDate').value, view: state.historyView, mode: state.calendarMode,
    x: results.scrollLeft, y: results.scrollTop, weekX: week?.scrollLeft || 0, weekY: week?.scrollTop || 0
  };
}

let pendingPushReminderMonth = new URLSearchParams(location.search).get('qjlReminderMonth');
function openPushReminder(month) {
 if(!/^(20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/.test(month||''))return;
 pendingPushReminderMonth=month;
 if(!state.user)return;
 if(state.submitInFlight||state.bulkSubmitInFlight||state.calendarMovePending||window.QuickJiraBatch?.running){showToast('Có nhắc logwork tháng '+month+'. Hoàn tất lượt xử lý hiện tại rồi bấm lại thông báo.');return;}
 if(state.calendarDrafts.size){if(!confirm('Mở lịch tháng được nhắc sẽ bỏ lịch nháp đang sửa. Tiếp tục?'))return;clearCalendarDrafts();}
 pendingPushReminderMonth=null;
 const url=new URL(location.href);url.searchParams.delete('qjlReminderMonth');history.replaceState(null,'',url.href);
 historyNavigation={view:'calendar',mode:'month',date:month+'-01',x:0,y:0,weekX:0,weekY:0};
 state.historyView='calendar';state.calendarMode='month';$('historyDate').value=month+'-01';
 if($('historyOverlay').getAttribute('aria-hidden')==='false'){resetCalendarViewer();renderWorklogHistory();void loadWorklogHistory({quiet:true});}
 else openHistory();
}
navigator.serviceWorker?.addEventListener('message',event=>{if(event.data?.type==='QJL_OPEN_LOGWORK_REMINDER')openPushReminder(event.data.month);});

function openHistory() {
  if ($('historyOverlay').getAttribute('aria-hidden') === 'false') return;
  resetCalendarViewer();
  resetProjectPalette();
  closeCorrection({ immediate: true });
  const saved = historyNavigation;
  if (saved) {
    state.historyView = saved.view;
    state.calendarMode = saved.mode;
    $('historyDate').value = saved.date;
  } else {
    $('historyDate').value = vietnamToday();
  }
  openOverlay('historyOverlay', 'closeHistoryBtn');
  renderWorklogHistory();
  const sequence = state.historySeq + 1;
  void loadWorklogHistory({ quiet: true }).then(() => {
    if (!saved) return;
    requestAnimationFrame(() => {
      if (sequence !== state.historySeq || $('historyOverlay').getAttribute('aria-hidden') !== 'false') return;
      $('historyResults').scrollTo(saved.x, saved.y);
      $('weeklyCalendar').querySelector('.weekly-scroll')?.scrollTo(saved.weekX, saved.weekY);
    });
  });
}

function closeHistory() {
  if (window.QuickJiraBatch?.active) return QuickJiraBatch.back();
  closeCalendarZoom(false);
  if (state.calendarMovePending) return;
  if (state.calendarDrafts.size) { openCalendarSave({ closeAfter: true }); return; }
  resetCalendarInteraction();
  void exitCalendarFullscreen();
  closeCorrection({ immediate: true });
  closeOverlay('historyOverlay');
}

function addAuditEntry(entry) {
  state.auditHistory = [{
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    ...entry
  }, ...state.auditHistory].slice(0, 40);
  writeStorage(STORAGE.audit, state.auditHistory);
  renderAuditHistory();
}

function renderAuditHistory() {
  const wrap = $('auditHistory');
  if (!wrap) return;
  if (!state.auditHistory.length) {
    wrap.innerHTML = '<div class="template-empty">Chưa có lịch sử thao tác trên thiết bị này.</div>';
    return;
  }
  wrap.innerHTML = state.auditHistory.slice(0, 20).map(item => {
    const when = item.at ? new Date(item.at).toLocaleString('vi-VN') : '';
    const status = item.ok ? '✓' : '×';
    const segments = Array.isArray(item.segments) && item.segments.length
      ? item.segments.map(s => `${escapeHtml(s.start)}–${escapeHtml(s.end)}`).join(', ')
      : '';
    return `<div class="audit-history-item ${item.ok ? 'ok' : 'bad'}">
      <div><strong>${status} ${escapeHtml(item.key || item.type || 'Logwork')}</strong><small>${escapeHtml(when)}</small></div>
      <span>${escapeHtml(item.message || segments || '')}</span>
    </div>`;
  }).join('');
}


function formatHistoryTimeSpent(minutes) {
  return QuickJiraCalendar.displayDuration(minutes);
}

function enhanceDurationInputs(root = document) {
  root.querySelectorAll('#timeSpent, #correctionTimeSpent, .bulk-time').forEach((input, index) => {
    if (input.closest('.duration-stepper')) return;
    if (!input.id) input.id = `bulk-time-${index}`;
    const group = document.createElement('span');
    group.className = 'duration-stepper';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Thời lượng, tăng giảm mỗi lần 30 phút');
    input.parentNode.insertBefore(group, input);
    group.append(input);
    const controls = document.createElement('span');
    controls.className = 'duration-step-controls';
    controls.innerHTML = `<button type="button" data-step="1" aria-label="Tăng 30 phút" aria-controls="${input.id}" title="Tăng 30 phút"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 10 4-4 4 4"/></svg></button><button type="button" data-step="-1" aria-label="Giảm 30 phút" aria-controls="${input.id}" title="Giảm 30 phút"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button>`;
    group.append(controls);
    const sync = () => {
      const minutes = QuickJiraUi.durationMinutes(input.value);
      controls.querySelector('[data-step="1"]').disabled = input.disabled || (Number.isFinite(minutes) && minutes >= 960);
      controls.querySelector('[data-step="-1"]').disabled = input.disabled || (Number.isFinite(minutes) && minutes <= 30);
    };
    const step = direction => {
      const next = QuickJiraUi.stepDuration(input.value, direction);
      if (next === null) { validateDurationField(input); return; }
      input.value = next;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
    };
    controls.querySelectorAll('button').forEach(button => button.addEventListener('click', () => step(Number(button.dataset.step))));
    input.addEventListener('keydown', event => {
      if (!['ArrowUp', 'ArrowDown'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      if (controls.querySelector(`[data-step="${event.key === 'ArrowUp' ? 1 : -1}"]`).disabled) return;
      step(event.key === 'ArrowUp' ? 1 : -1);
    });
    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
    input.addEventListener('blur', () => { if (input.value.trim()) validateDurationField(input); });
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validateDurationField(input); });
    input._syncDurationStepper = () => { sync(); if (input.getAttribute('aria-invalid') === 'true') validateDurationField(input); };
    sync();
  });
}

function showFieldError(input, message = '') {
  const id = `${input.id}-error`;
  let error = $(id);
  if (!error && !message) return;
  if (!error) {
    error = document.createElement('small');
    error.id = id;
    error.className = 'field-error hidden';
    error.setAttribute('aria-live', 'polite');
    (input.closest('.duration-stepper') || input.closest('.qjl-date-control') || input).after(error);
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), id].filter(Boolean).join(' '));
  }
  error.textContent = message;
  error.classList.toggle('hidden', !message);
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function validateDurationField(input) {
  const minutes = QuickJiraUi.durationMinutes(input.value);
  const valid = Number.isFinite(minutes) && minutes > 0;
  showFieldError(input, valid ? '' : 'Nhập thời lượng hợp lệ, ví dụ 30m, 1h hoặc 1h 30m.');
  return valid;
}

function validateDurationFields(root) {
  const inputs = [...root.querySelectorAll('#timeSpent, #correctionTimeSpent, .bulk-time')];
  const invalid = inputs.filter(input => !validateDurationField(input));
  if (invalid.length) invalid[0].focus();
  return !invalid.length;
}

function setPasswordVisible(visible) {
  $('password').type = visible ? 'text' : 'password';
  const button = $('togglePasswordBtn');
  button.setAttribute('aria-pressed', String(visible));
  button.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  button.title = visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
}

function vietnamToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function fetchHistoryRange(range, key = '', force = false, summaryScope = false, monthOverview = false, calendarPreflight = false, {silentBusy=false}={}) {
  const user = state.user;
  const revision = state.historyRevision;
  const cacheKey = `${range.start}|${range.end}|${key}|${calendarPreflight ? 'calendar-preflight' : summaryScope === 'fast' ? 'summary-fast' : summaryScope ? 'summary' : monthOverview ? 'month-overview' : 'history'}`;
  const cached = state.historyCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.at < (summaryScope === 'fast' && !historyIsPartial(cached.data) ? 120000 : 20000)) return cached.data;
  const data = await api(`/api?action=worklog-history&date=${encodeURIComponent(range.start)}${range.end !== range.start ? `&endDate=${encodeURIComponent(range.end)}` : ''}${key ? `&key=${encodeURIComponent(key)}` : ''}&revision=${revision}${force ? '&force=1' : ''}${calendarPreflight ? '&scope=calendar-preflight' : summaryScope === 'fast' ? '&scope=summary-fast' : summaryScope ? '&scope=summary' : monthOverview ? '&scope=calendar-month' : ''}`, { method: 'GET', cache: 'no-store',silentBusy });
  if (state.user === user && state.historyRevision === revision) state.historyCache.set(cacheKey, { at: Date.now(), data });
  return data;
}

function historyIsPartial(data) {
  return !!(data.skipped?.length || data.truncated || data.sourceDetails?.metadataError || data.sourceDetails?.overtimeUnavailable);
}

function dashboardPeriodLabel(range){return range.start===range.end?summaryDateLabel(range.start):`${range.start.slice(8)}/${range.start.slice(5,7)} – ${summaryDateLabel(range.end)}`;}
function renderDashboardPeriod(kind,metric,{loading=false,error=false}={}){
  const prefix='dashboard'+kind,card=$(prefix+'Card'),status=loading?'loading':error?'error':metric.status;
  card.dataset.state=status;card.classList.toggle('is-complete',status==='complete');
  $(prefix+'Check').hidden=status!=='complete';
  $(prefix).textContent=loading||error?'—':QuickJiraCalendar.displayDuration(metric.minutes);
  $(prefix+'Target').textContent=metric.target?'/ '+QuickJiraCalendar.displayDuration(metric.target):kind==='Today'?'· Ngày nghỉ':'/ —';
  $(prefix+'Bar').style.width=`${loading||error?0:metric.percent}%`;
  const meter=$(prefix+'Bar').parentElement;meter.setAttribute('aria-valuenow',String(Math.round(loading||error?0:metric.percent)));meter.setAttribute('aria-valuetext',loading?'Đang tải':error?'Chưa tải được':metric.partial?'Dữ liệu tạm tính':`${QuickJiraCalendar.displayDuration(metric.minutes)} / ${QuickJiraCalendar.displayDuration(metric.target)}`);
  const remaining=$(prefix+'Remaining');remaining.hidden=status==='complete';
  remaining.textContent=loading?'Đang tải…':error?'Chưa tải được dữ liệu':metric.partial?'Tạm tính · Dữ liệu chưa đầy đủ':!metric.target?(kind==='Today'?'Ngày nghỉ':'Không có ngày làm việc'):`Còn thiếu ${QuickJiraCalendar.displayDuration(metric.remaining)}`;
  const days=$(prefix+'Days');days.hidden=kind==='Today';days.textContent=`${metric.workingDays} ngày làm việc${kind==='Week'&&metric.holidayDays?' · '+metric.holidayDays+' ngày nghỉ':''}`;
}
function resetDashboardCompletion(){for(const kind of ['Today','Week','Month']){$('dashboard'+kind+'Check').hidden=true;$('dashboard'+kind+'Card').classList.remove('is-complete');}}
async function refreshDashboard({ force = false } = {}) {
  if(!state.user)return;
  const seq=++state.dashboardSeq,user=state.user,date=vietnamToday(),revision=state.historyRevision;
  const current=()=>seq===state.dashboardSeq&&state.user===user&&state.historyRevision===revision&&vietnamToday()===date;
  const model=QuickJiraDashboardProgress,ranges=model.ranges(date),monthParts=model.monthParts(date);
  $('dashboardCard').classList.remove('hidden');$('dashboardCard').dataset.cached='false';$('dashboardCard').setAttribute('aria-busy','true');
  $('refreshDashboardBtn').disabled=true;$('dashboardState').textContent='Đang cập nhật giờ từ Jira…';resetDashboardCompletion();
  $('dashboardRange').textContent=`${summaryDateLabel(date)} · Giờ Việt Nam`;
  for(const [kind,range]of [['Today',ranges.day],['Week',ranges.week],['Month',ranges.month]]){
    $('dashboard'+kind+'Range').textContent=dashboardPeriodLabel(range);
    $('dashboard'+kind).textContent='—';$('dashboard'+kind+'Target').textContent='/ —';$('dashboard'+kind+'Bar').style.width='0%';$('dashboard'+kind+'Remaining').hidden=false;$('dashboard'+kind+'Remaining').textContent='Đang tải…';$('dashboard'+kind+'Days').textContent='';
  }
  try{
    await window.QuickJiraCompanyCalendar?.ensureReady();if(!current())return;
    const calendarRevision=window.QuickJiraCompanyCalendar?.getRevision?.();
    const isCurrent=()=>current()&&calendarRevision===window.QuickJiraCompanyCalendar?.getRevision?.();
    for(const [kind,range]of [['Today',ranges.day],['Week',ranges.week],['Month',ranges.month]])renderDashboardPeriod(kind,model.period([],range),{loading:true});
    // Start all independent reads together; only week completion is needed for today's/week's first paint.
    const weekRead=fetchHistoryRange(ranges.week,'',force);
    const restRead=Promise.all(monthParts.map(range=>fetchHistoryRange(range,'',force)));
    const monthRead=Promise.all([weekRead,restRead]);monthRead.catch(()=>{});
    let weekResult=null,weekError=null;
    try{weekResult=await weekRead;if(!isCurrent())return;
      for(const [kind,range]of [['Today',ranges.day],['Week',ranges.week]])renderDashboardPeriod(kind,model.period(weekResult.items||[],range,{complete:!historyIsPartial(weekResult)}));
      state.dashboardDate=date;state.dashboardUpdated=Date.now();
    }catch(e){weekError=e;if(!isCurrent())return;for(const [kind,range]of [['Today',ranges.day],['Week',ranges.week]])renderDashboardPeriod(kind,model.period([],range),{error:true});}
    let monthPartial=false,monthError=null;
    try{const [week,rest]=await monthRead;if(!isCurrent())return;const sources=[week,...rest];monthPartial=sources.some(historyIsPartial);
      const metric=model.period(sources.flatMap(x=>x.items||[]),ranges.month,{complete:!monthPartial});monthPartial=metric.partial;renderDashboardPeriod('Month',metric);
    }catch(e){monthError=e;if(!isCurrent())return;renderDashboardPeriod('Month',model.period([],ranges.month),{error:true});}
    if(!isCurrent())return;
    const partial=monthPartial||(weekResult&&model.period(weekResult.items||[],ranges.week,{complete:!historyIsPartial(weekResult)}).partial);
    $('dashboardState').textContent=weekError?'Chưa tải được giờ. '+weekError.message:monthError?'Ngày/tuần đã cập nhật; tháng chưa tải được. Bấm cập nhật để thử lại.':partial?'Dữ liệu chưa đầy đủ · Chưa xác nhận đủ giờ. Bấm cập nhật để thử lại.':`Cập nhật ${new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(new Date())} · Giờ Việt Nam`;
  }catch(error){if(!current())return;for(const [kind,range]of [['Today',ranges.day],['Week',ranges.week],['Month',ranges.month]]){renderDashboardPeriod(kind,model.period([],range),{error:true});$('dashboard'+kind+'Target').textContent='/ —';$('dashboard'+kind+'Days').textContent='';}$('dashboardState').textContent='Chưa tải được giờ. '+error.message;}
  finally{if(seq===state.dashboardSeq){$('refreshDashboardBtn').disabled=false;$('dashboardCard').setAttribute('aria-busy','false');window.QuickJiraResume?.schedule();}}
}

function calendarAppearance(item) {
  const ot = QuickJiraCalendar.isOvertime(item);
  const project = QuickJiraCalendar.projectKey(item);
  let style = '', classes = ot ? ' is-ot' : '';
  if (state.projectColors && !ot) {
    const palette = QuickJiraCalendar.paletteFor(project, state.projectPalette, { previous: state.previousProjectPalette });
    state.projectPalette = palette.registry;
    if (palette.changed) writeStorage(STORAGE.projectPaletteHistory, { ...state.previousProjectPalette, ...palette.registry });
    style = `--project-hue:${palette.color.h};--project-saturation:${palette.color.s}%;--project-lightness:${palette.color.l}%;--project-dark-lightness:${(palette.color.l === 90 ? 21 : 24)}%;`;
    classes += ' has-project-color';
  }
  return { ot, project, style, classes, badge: ot ? '<span class="ot-ribbon" aria-hidden="true">OT</span>' : '' };
}

function calendarLogLabel(item) {
  if (item.batchNew) {
    const label = item.batchStatus || (item.batchOverlap ? 'Chưa log · Trùng' : 'Chưa log');
    const tone = item.batchStatus === 'Đã log' ? 'saved' : item.batchStatus === 'Cần kiểm tra Jira' ? 'warning' : 'draft';
    return { label, tone };
  }
  if (item.calendarSplitUncertain) return { label: 'Cần đối chiếu', tone: 'warning' };
  return calendarIsDraft(item) ? { label: 'Chưa lưu', tone: 'draft' } : { label: 'Đã log', tone: 'saved' };
}

let weekFitFrame = 0;
function fitWeekToViewport() {
  applyCalendarZoomGeometry();
}
function scheduleWeekFit() {
  cancelAnimationFrame(weekFitFrame);
  weekFitFrame = requestAnimationFrame(() => { weekFitFrame=0; fitWeekToViewport(); });
}

function renderWeeklyCalendar(date) {
  const week = QuickJiraUi.weekRange(date);
  const days = week.days;
  const displayed = calendarRenderedItems = calendarPreviewItems();
  const eventIndexes = new Map(displayed.map((item,index)=>[item,index]));
  const items = displayed.filter(item => days.includes(item.date) && Number(item.minutes) > 0);
  const summary = QuickJiraUi.workSummary(displayed, date);
  const format = QuickJiraCalendar.displayDuration;
  $('calendarWeekSummary').innerHTML = `<strong>${format(summary.weekly)} <small>/ ${format(summary.weekTarget)}</small></strong><span>${state.historyNotice ? 'Tạm tính · dữ liệu chưa đầy đủ' : summary.weekRemaining ? `Còn ${format(summary.weekRemaining)}` : 'Đã đủ giờ thường tuần'}${summary.weekend ? ` · Ngày nghỉ ${format(summary.weekend)}` : ''}</span>`;
  let from = 8 * 60, to = 18 * 60;
  for (const item of items) { from = Math.min(from, Math.floor(QuickJiraUi.minuteOfDay(item.start) / 60) * 60); to = Math.max(to, Math.min(1440, Math.ceil((QuickJiraUi.minuteOfDay(item.start) + Number(item.minutes)) / 60) * 60)); }
  const height = to - from; // CSS scale stretches in fullscreen; all events keep the same minute ratio.
  const signature=()=>JSON.stringify([date,days,state.user?.username,calendarViewedUser?.key,calendarReadOnly(),state.projectColors,state.projectPalette,
    displayed.map(item=>[item.key,item.id,item.project,item.date,item.start,item.end,item.minutes,item.timeSpentSeconds,item.summary,item.description,item.overtime,item.overtimeKnown,item.calendarReadOnly,item.calendarSplitRoot,item.calendarSplitCount,item.calendarSplitUncertain,item.batchStatus,item.batchOverlap,calendarIsDraft(item)])]);
  const existing=$('weeklyCalendar').querySelector('.weekly-inner');
  if(existing?._calendarSignature===signature()){fitWeekToViewport();return;}

  const timeText = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const ticks = Array.from({ length: (to - from) / 60 + 1 }, (_, index) => `<span style="top:calc(${index * 60} * var(--week-minute-px, 1px))">${timeText(from + index * 60)}</span>`).join('');
  const headers = days.map((day, index) => {
    const holidayName = QuickJiraWorkHolidays.name(day);
    const total = displayed.filter(item => item.date === day && item.overtime !== true && item.overtimeKnown !== false).reduce((sum, item) => sum + Number(item.minutes || 0), 0);
    return `<button type="button" class="week-day-heading${QuickJiraWorkHolidays.isHoliday(day) ? ' is-holiday' : ''}${index >= 5 ? ' is-weekend' : ''}${day === vietnamToday() ? ' is-today' : ''}${day === date ? ' is-selected' : ''}${QuickJiraWorkHolidays.isWorkingDay(day) && total >= 480 ? ' is-complete' : ''}" aria-pressed="${day === date}"${day === vietnamToday() ? ' aria-current="date"' : ''} data-week-day="${day}" title="Chọn ngày ${day}${QuickJiraWorkHolidays.isHoliday(day) ? ' · ' + escapeHtml(QuickJiraWorkHolidays.name(day)) + ' · Tự phân bổ bỏ qua; kéo tay vẫn được.' : ''}"><span>${['T2','T3','T4','T5','T6','T7','CN'][index]} · ${day.slice(8)}/${day.slice(5,7)}</span>${holidayName ? `<small class="calendar-holiday-name">${escapeHtml(holidayName)}</small>` : ''}<strong>${format(total)}${QuickJiraWorkHolidays.isWorkingDay(day) ? ' <small>/ 8h</small>' : ''}</strong><i aria-hidden="true"><b style="width:${Math.min(100, total / 480 * 100)}%"></b></i></button>`;
  }).join('');
  const columns = days.map(day => {
    const events = QuickJiraUi.timedLayout(items.filter(item => item.date === day));
    const slots = Array.from({ length: Math.ceil((to - from) / 30) }, (_, index) => from + index * 30)
      .filter(minute => !events.some(event => event.start < minute + 30 && event.end > minute))
      .map(minute => `<button type="button" class="calendar-time-slot" data-calendar-slot="${timeText(minute)}" style="top:calc(${minute - from} * var(--week-minute-px, 1px));height:calc(30 * var(--week-minute-px, 1px))" aria-label="Logwork ngày ${day.split('-').reverse().join('/')} lúc ${timeText(minute)}"${calendarReadOnly() ? ' disabled' : ''}><span>${timeText(minute)}</span></button>`).join('');
    return `<div class="week-day-column${QuickJiraWorkHolidays.isHoliday(day) ? ' is-holiday' : ''}${isWeekendDateClient(day) ? ' is-weekend' : ''}" data-calendar-date="${day}" data-from-minute="${from}">${slots}${events.map(event => {
      const globalIndex = eventIndexes.get(event.item);
      const appearance = calendarAppearance(event.item);
      const logState = calendarLogLabel(event.item);
      const label = `${logState.label} · ${event.item.calendarSplitRoot?(event.item.calendarSplitCount?'Nhóm '+event.item.calendarSplitCount+' phần · Kéo để gom lại · ':'Nhóm tách cần đối chiếu · '):''}${event.item.key}${appearance.ot ? ' · OT' : ''} · ${event.item.start}–${event.item.end} · ${format(event.item.minutes)} · ${event.item.summary || event.item.description || ''}`;
      return `<button type="button" class="week-worklog-block${event.item.calendarSplitRoot&&!event.item.calendarSplitUncertain?' is-split-group':''}${calendarIsDraft(event.item) ? ' is-calendar-draft' : ''}${event.item.batchOverlap?' is-batch-overlap':''}${event.item.calendarReadOnly?' is-batch-existing':''}${appearance.classes}${event.end - event.start < 40 ? ' is-short' : ''}${event.end - event.start < 20 ? ' is-tiny' : ''}" data-week-event="${globalIndex}" data-log-state="${logState.tone}" style="${appearance.style}top:calc(${event.start - from} * var(--week-minute-px, 1px));height:calc(${event.end - event.start} * var(--week-minute-px, 1px));left:calc(${event.lane / event.lanes * 100}% + 2px);width:calc(${100 / event.lanes}% - 4px)" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${appearance.badge}<strong><span class="calendar-log-key">${escapeHtml(event.item.key)}</span> <em class="calendar-log-label${event.item.batchNew ? ' batch-new-label' : event.item.calendarReadOnly ? ' batch-existing-label' : ''}">${escapeHtml(logState.label)}</em></strong><span>${escapeHtml(event.item.start)}–${escapeHtml(event.item.end)} · ${escapeHtml(format(event.item.minutes))}</span><small>${escapeHtml(event.item.summary || event.item.description || '')}</small>${calendarReadOnly()||event.item.calendarReadOnly||(event.item.calendarSplitRoot&&!event.item.batchNew)?'':'<span class="calendar-resize-handle" data-calendar-resize title="Kéo cạnh dưới để đổi thời lượng" aria-hidden="true"></span>'}</button>`;
    }).join('')}</div>`;
  }).join('');
  $('weeklyCalendar').innerHTML = `<div class="weekly-scroll" tabindex="0" aria-label="Lịch tuần theo khung giờ, cuộn ngang để xem đủ ngày"><div class="weekly-inner" style="--week-days:${days.length};--week-minute-px:1px;--week-morning-start:${480 - from};--week-morning-end:${720 - from};--week-afternoon-start:${810 - from};--week-afternoon-end:${1050 - from}"><div class="week-grid-heading"><span class="week-time-heading">Giờ</span>${headers}</div><div class="week-grid-body" data-minute-range="${height}" style="height:calc(${height} * var(--week-minute-px, 1px))"><div class="week-time-ruler">${ticks}</div>${columns}</div></div></div>`;
  $('weeklyCalendar').querySelector('.weekly-inner')._calendarSignature=signature();
  fitWeekToViewport();
  $('weeklyCalendar').querySelectorAll('[data-week-day]').forEach(button => button.addEventListener('click', () => {
    $('historyDate').value = button.dataset.weekDay;
    syncCalendarControls();
    $('weeklyCalendar').querySelectorAll('[data-week-day]').forEach(el => {
      const selected = el.dataset.weekDay === button.dataset.weekDay;
      el.classList.toggle('is-selected', selected);
      el.setAttribute('aria-pressed', String(selected));
    });
    // Week view stays on the time grid; details open from each worklog block.
  }));
}

function setCalendarMode(mode) {
  if (state.calendarMode === mode) return;
  state.calendarMode = mode;
  void loadWorklogHistory({ quiet: true });
}

async function consumeApiResponse(response, onProgress) {
  if (!response.headers.get('content-type')?.includes('application/x-ndjson')) {
    let data;
    try { data = await response.json(); } catch { data = { ok: false, error: 'Server trả về dữ liệu không hợp lệ.' }; }
    return { data, status: response.status };
  }
  let final = null, pending = '';
  const decoder = new TextDecoder();
  const readLine = line => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === 'progress') onProgress?.(event);
    if (event.type === 'result') final = { data: event.data, status: Number(event.status || response.status) };
  };
  try {
    if (response.body?.getReader) {
      const reader = response.body.getReader();
      while (true) {
        const { value, done } = await reader.read();
        pending += done ? decoder.decode() : decoder.decode(value, { stream: true });
        const lines = pending.split('\n'); pending = lines.pop();
        for (const line of lines) readLine(line);
        if (pending.length > 2 * 1024 * 1024) throw new Error('INVALID_STREAM');
        if (done) break;
      }
      if (pending.trim()) readLine(pending);
    } else {
      for (const line of (await response.text()).split('\n')) readLine(line);
    }
    if (!final) throw new Error('MISSING_RESULT');
    return final;
  } catch {
    const error = new Error('Kết nối gián đoạn; chưa xác định kết quả log. Hãy kiểm tra lịch sử trước khi gửi lại.');
    error.code = 'RESULT_UNKNOWN';
    throw error;
  }
}

function startLogProgress(mode, count = 1) {
  clearInterval(state.logProgressTimer); clearTimeout(state.logProgressHideTimer);
  state.logProgress = { mode, count, started: Date.now(), percent: 0, phase: 'Đang chuẩn bị; chưa ghi dữ liệu lên Jira', active: true, commitLocked: false };
  const panel = $('logProgressPanel'), dialog = $('logProgressDialog');
  clearUiAnimation(panel);
  panel.classList.remove('hidden', 'is-error', 'is-complete');
  state.logProgressSource = document.activeElement;
  if (!dialog.open) dialog.showModal();
  document.documentElement.classList.add('log-progress-open');
  panel.tabIndex = -1;
  panel.focus({ preventScroll: true });
  showAnimated(panel);
  QuickJiraBusy.sync();
  $('logProgressTitle').textContent = mode === 'bulk' ? `Đang log ${count} task` : 'Đang logwork';
  $('closeLogProgressBtn').classList.add('hidden');window.QuickJiraOperations?.resetProgress();
  paintLogProgress();
  state.logProgressTimer = setInterval(paintLogProgress, 500);
}

function closeLogProgress() {
  if (state.logProgress?.active) return;
  clearTimeout(state.logProgressHideTimer);
  hideAnimated($('logProgressPanel'), () => {
    $('logProgressDialog').close();
    document.documentElement.classList.remove('log-progress-open');
    const source = state.logProgressSource;
    if (source?.isConnected && source.getClientRects().length && !source.disabled) source.focus({ preventScroll: true });
  });
}

function updateLogProgress(event) {
  const progress = state.logProgress;
  if (!progress?.active) return;
  progress.percent = Math.max(progress.percent, Math.min(progress.commitLocked ? 99 : 79, Math.round(Number(event.percent) || 0)));
  progress.phase = String(event.phase || progress.phase);
  window.QuickJiraOperations?.sync();
  paintLogProgress();
}

function paintLogProgress() {
  const progress = state.logProgress;
  if (!progress) return;
  const elapsed = Date.now() - progress.started;
  $('logProgressPercent').textContent = `${progress.percent}%`;
  $('logProgressBar').style.width = `${progress.percent}%`;
  $('logProgressMeter').setAttribute('aria-valuenow', String(progress.percent));
  $('logProgressPhase').textContent = progress.phase;
  $('logProgressElapsed').textContent = `Đã chạy ${Math.floor(elapsed / 1000)}s`;

}

function finishWorklogResult(data) {
  const warnings=data.commitConfirmed ? [data.transition,...(data.transitions||[])].filter(x=>x&&x.ok===false) : [];
  if(warnings.length)finishLogProgress(false,{code:'TRANSITION_INCOMPLETE',message:'Worklog đã lưu trên Jira, nhưng '+warnings.length+' task chưa cập nhật trạng thái. Không log lại phần giờ đã lưu.'});
  else finishLogProgress(true);
}
function finishLogProgress(success, error) {
  const progress = state.logProgress;
  if (!progress) return;
  clearInterval(state.logProgressTimer);
  progress.active = false;window.QuickJiraOperations?.sync();
  progress.phase = success ? 'Đã nhận kết quả hoàn tất từ Jira' : error?.code === 'OPERATION_CANCELLED' && !progress.commitLocked ? 'Đã ngưng; chưa ghi dữ liệu lên Jira' : error?.code === 'RESULT_UNKNOWN' ? 'Chưa xác định kết quả; hãy kiểm tra lịch sử trước khi gửi lại' : `Chưa hoàn tất: ${error?.message || 'Có lỗi xảy ra'}`;
  if (success) {
    progress.percent = 100;
  } else progress.percent = Math.min(99,progress.percent);
  $('logProgressTitle').textContent = success ? 'Logwork hoàn tất' : error?.code === 'RESULT_UNKNOWN' ? 'Cần kiểm tra kết quả' : 'Logwork chưa hoàn tất';
  $('logProgressPanel').classList.toggle('is-error', !success);
  $('logProgressPanel').classList.toggle('is-complete', success);
  $('closeLogProgressBtn').classList.remove('hidden');
  paintLogProgress();
  QuickJiraBusy.sync();
  if (success) state.logProgressHideTimer = setTimeout(closeLogProgress, 1000);
}

function historyDayLabel(date, monthOnly = false) {
  return new Intl.DateTimeFormat('vi-VN', monthOnly ? { month: 'long', year: 'numeric', timeZone: 'UTC' } : { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

function syncCalendarControls() {
  syncCalendarZoom();
  const date = $('historyDate').value || todayLocal();
  if (!QuickJiraUi.validDate(date)) return;
  if ($('calendarDate').value !== date) $('calendarDate').value = date;
  const weekly = state.calendarMode === 'week';
  $('historyOverlay').classList.toggle('is-week-view', weekly);
  $('calendarDayHeading').classList.toggle('hidden', weekly);
  $('calendarAgenda').classList.toggle('hidden', weekly);
  const week = QuickJiraUi.weekRange(date);
  $('calendarMonthLabel').textContent = weekly ? `${week.start.split('-').reverse().join('/')} – ${week.end.split('-').reverse().join('/')}` : historyDayLabel(date, true);
  $('calendarPrevBtn').setAttribute('aria-label', weekly ? 'Tuần trước' : 'Tháng trước');
  $('calendarNextBtn').setAttribute('aria-label', weekly ? 'Tuần sau' : 'Tháng sau');
  $('calendarPrevBtn').title = weekly ? 'Tuần trước' : 'Tháng trước';
  $('calendarNextBtn').title = weekly ? 'Tuần sau' : 'Tháng sau';
  $('calendarWeekBtn').classList.toggle('is-active', weekly);
  $('calendarMonthBtn').classList.toggle('is-active', !weekly);
  $('calendarWeekBtn').setAttribute('aria-pressed', String(weekly));
  $('calendarMonthBtn').setAttribute('aria-pressed', String(!weekly));
  $('weeklyCalendar').classList.toggle('hidden', !weekly);
  $('monthlyCalendar').classList.toggle('hidden', weekly);
  $('calendarWeekSummary').classList.toggle('hidden', !weekly);
  if (weekly && (state.historyLoading || !state.historyLoaded || state.historyError)) $('calendarWeekSummary').innerHTML = '<strong>—</strong><span>Chưa xác định tổng giờ và mục tiêu theo lịch công ty</span>';
  $('calendarProjectColorsBtn').setAttribute('aria-pressed', String(state.projectColors));
  $('calendarProjectColorsBtn').setAttribute('aria-label', state.projectColors ? 'Tắt màu theo dự án' : 'Bật màu theo dự án');
  $('calendarProjectColorsBtn').title = $('calendarProjectColorsBtn').getAttribute('aria-label');
  $('calendarHelp').textContent = weekly ? 'Bấm chỗ trống để log đúng giờ · Kéo block đổi giờ, kéo cạnh dưới đổi thời lượng; mobile nhấn giữ để chỉnh sửa · Chạm block để xem chi tiết.' : 'Số giờ trong ô là tổng worklog đã ghi. Chọn ngày để xem chi tiết.';
  if(window.QuickJiraBatch?.active) ['calendarPrevBtn','calendarNextBtn','calendarTodayBtn','calendarDate','calendarMonthBtn','calendarWeekBtn','calendarViewerBtn','calendarRefreshBtn','historyListViewBtn'].forEach(id=>{if($(id))$(id).disabled=true;});
  return { date, weekly };
}

function renderWorklogCalendar() {
  const controls = syncCalendarControls();
  if (!controls) return;
  const { date, weekly } = controls;
  if (weekly) {
    renderWeeklyCalendar(date);
    $('calendarDayHeading').replaceChildren();
    $('calendarAgenda').replaceChildren();
  } else {
    renderMonthlyCalendar(date);
    renderCalendarAgenda(date);
  }
}

let monthDetailSeq=0;
async function loadMonthDayOvertime({force=false}={}) {
  const token=++monthDetailSeq;
  if(!state.user||state.historyView!=='calendar'||state.calendarMode!=='month'||state.historyLoading||!state.historyLoaded||$('historyOverlay').getAttribute('aria-hidden')!=='false') return;
  const date=$('historyDate').value, items=state.historyItems.filter(item=>item.date===date);
  if(!items.some(item=>item.overtimeKnown===false)) return;
  const user=state.user,revision=state.historyRevision,sequence=state.historySeq,target=calendarViewedUser?.key||'';
  const current=()=>token===monthDetailSeq&&state.user===user&&state.historyRevision===revision&&state.historySeq===sequence&&state.historyView==='calendar'&&state.calendarMode==='month'&&$('historyDate').value===date&&(calendarViewedUser?.key||'')===target&&$('historyOverlay').getAttribute('aria-hidden')==='false';
  try {
    const range={start:date,end:date};
    const data=calendarReadOnly()?await fetchCalendarViewerHistory(range,force,false):await fetchHistoryRange(range,'',force);
    if(!current())return;
    const known=new Map((data.items||[]).map(item=>[item.key+'|'+item.id,item]));
    state.historyItems=state.historyItems.map(item=>{
      const value=known.get(item.key+'|'+item.id);
      return item.date===date&&value?{...item,overtime:value.overtime,overtimeKnown:value.overtimeKnown,overtimeSource:value.overtimeSource}:item;
    });
    renderCalendarAgenda(date);
  } catch(error) {
    // Core month totals remain available; never infer unknown OT as regular time.
    if(current())$('calendarAgenda').setAttribute('data-overtime-state','unavailable');
  }
}

function renderMonthlyCalendar(date) {
  const totals = new Map();
  for (const item of state.historyItems) {
    const current = totals.get(item.date) || { minutes: 0, count: 0 };
    current.minutes += Number(item.minutes || 0);
    current.count += 1;
    totals.set(item.date, current);
  }
  $('calendarGrid').innerHTML = QuickJiraUi.monthCells(date).map(day => {
    if (!day) return '<span class="calendar-blank" aria-hidden="true"></span>';
    const total = totals.get(day);
    const holidayName = QuickJiraWorkHolidays.name(day);
    const label = `${historyDayLabel(day)}${holidayName ? ' · ' + holidayName : ''} · ${total ? `${formatHistoryTimeSpent(total.minutes)}, ${total.count} worklog` : 'Chưa có worklog'}`;
    return `<button type="button" class="calendar-day${holidayName ? ' is-holiday' : ''}${total ? ' has-worklogs' : ''}${day === todayLocal() ? ' is-today' : ''}${day === date ? ' is-selected' : ''}" data-date="${day}" aria-pressed="${day === date}" aria-label="${escapeHtml(label)}"${day === todayLocal() ? ' aria-current="date"' : ''}><span class="calendar-day-number">${Number(day.slice(-2))}</span>${holidayName ? `<small class="calendar-holiday-name">${escapeHtml(holidayName)}</small>` : ''}<strong>${total ? escapeHtml(formatHistoryTimeSpent(total.minutes)) : '—'}</strong><small>${total ? `${total.count} log` : ''}</small></button>`;
  }).join('');
  $('calendarGrid').querySelectorAll('[data-date]').forEach(button => button.addEventListener('click', () => {
    $('historyDate').value = button.dataset.date;
    closeCorrection({ immediate: true });
    renderWorklogCalendar();
    void loadMonthDayOvertime();
    // Keep keyboard focus on the chosen day after replacing calendar buttons.
    $('calendarGrid').querySelector(`[data-date="${button.dataset.date}"]`)?.focus({ preventScroll: true });
  }));
}

function renderCalendarAgenda(date) {
  const items = state.historyItems.filter(item => item.date === date).sort((a, b) => a.start.localeCompare(b.start) || a.key.localeCompare(b.key));
  const minutes = items.reduce((sum, item) => sum + Number(item.minutes || 0), 0);
  $('calendarDayHeading').innerHTML = `<strong>${escapeHtml(historyDayLabel(date))}${QuickJiraWorkHolidays.isHoliday(date) ? `<small class="calendar-holiday-name">${escapeHtml(QuickJiraWorkHolidays.name(date))}</small>` : ''}</strong><span>${items.length} worklog · ${escapeHtml(formatHistoryTimeSpent(minutes))}</span>`;
  $('calendarAgenda').innerHTML = items.length ? items.map((item, index) => { const appearance = calendarAppearance(item), logState = calendarLogLabel(item); return `<button class="calendar-event${appearance.classes}" data-log-state="${logState.tone}" style="${appearance.style}" type="button" data-event-index="${index}" title="Xem và sửa ${escapeHtml(item.key)}${appearance.ot ? ' · OT' : ''}">${appearance.badge}<span class="calendar-event-time">${escapeHtml(item.start)}<small>${escapeHtml(item.end)}</small></span><span class="calendar-event-copy"><strong>${window.QuickJiraIssueIcons?.html(item)||''}${escapeHtml(item.key)} <em>${escapeHtml(formatHistoryTimeSpent(item.minutes))}</em> <em class="calendar-log-label">${escapeHtml(logState.label)}</em></strong><span>${escapeHtml(item.summary || item.description || 'Không có mô tả')}</span>${item.overtimeKnown===false?'<small class="calendar-ot-pending">OT: chưa xác nhận</small>':''}</span><span class="calendar-event-arrow" aria-hidden="true">›</span></button>`; }).join('') : '<p class="calendar-empty">Chưa có worklog trong ngày này.</p>';
  $('calendarAgenda').querySelectorAll('[data-event-index]').forEach(button => button.addEventListener('click', () => openCorrection(items[Number(button.dataset.eventIndex)])));
}

function renderWorklogHistory() {
  if(calendarGesture)cancelCalendarGesture({returnHover:false});
  cancelCalendarSwapMotion();
  if(!calendarKeepHoverOnRender)cancelCalendarHoverMotion();
  const wrap = $('worklogHistoryList');
  const stateEl = $('worklogHistoryState');
  if (!wrap || !stateEl) return;
  const calendar = state.historyView === 'calendar';
  const retainGrid=calendar&&state.historyLoading&&state.historyLoaded&&!state.historyError;
  syncCalendarViewer();
  $('historyTitle').nextElementSibling.textContent = calendar && state.calendarMode === 'week' ? 'Kéo để lưu tạm · Bấm icon lưu để cập nhật Jira; mobile nhấn giữ.' : 'Chọn ngày để xem worklog · Bấm worklog để xem, sửa hoặc xóa.';
  $('historyListFilters').classList.toggle('hidden', calendar);
  $('refreshWorklogHistoryBtn').classList.toggle('hidden', calendar);
  $('historyOverlay').classList.toggle('is-calendar-view', calendar);
  $('calendarFullscreenBtn').classList.toggle('hidden', !calendar);
  $('calendarOptionsBtn').classList.toggle('hidden', !calendar);
  $('calendarOptionsBtn').setAttribute('aria-expanded', String($('historyOverlay').classList.contains('calendar-options-open')));
  $('calendarRefreshBtn').disabled = state.historyLoading || state.calendarMovePending;
  syncCalendarSaveButton();
  $('calendarControls').classList.toggle('hidden', !calendar);
  syncCalendarZoom();
  if (calendar) syncCalendarControls();
  wrap.classList.toggle('hidden', calendar);
  $('worklogCalendar').classList.toggle('hidden', !calendar || (state.historyLoading&&!retainGrid) || !state.historyLoaded || !!state.historyError);
  $('historyListViewBtn').classList.toggle('is-active', !calendar);
  $('historyCalendarViewBtn').classList.toggle('is-active', calendar);
  $('historyListViewBtn').setAttribute('aria-pressed', String(!calendar));
  $('historyCalendarViewBtn').setAttribute('aria-pressed', String(calendar));
  $('historySummary').classList.toggle('hidden', !calendar && (state.historyLoading || !state.historyLoaded || !!state.historyError));
  if (calendar && !retainGrid && (state.historyLoading || !state.historyLoaded || state.historyError)) {
    $('historySummary').textContent = 'Worklog cá nhân · Giờ Việt Nam';
    $('historySummary').dataset.reportState = '';
  }
  let message = '';
  if (state.historyLoading) message = calendar ? `Đang tải worklog trong ${state.calendarMode === 'week' ? 'tuần' : 'tháng'} từ Jira...` : 'Đang tải worklog từ Jira...';
  else if (state.historyError) message = `Lỗi tải · ${state.historyError}`;
  else if (!state.historyLoaded) message = 'Chọn ngày hoặc KEY rồi tìm worklog.';
  else if (state.historyNotice) message = state.historyNotice;
  else if (!state.historyItems.length && !calendar) message = 'Chưa có worklog trong ngày đã chọn.';
  stateEl.textContent = message;
  stateEl.dataset.reportState = state.historyLoading ? 'loading' : state.historyError ? 'error'
    : state.historyNotice ? 'partial' : state.historyLoaded && !state.historyItems.length ? 'empty' : '';
  if (state.historyError || (state.historyNotice && !state.historyLoading)) {
    const retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'soft-btn history-retry-btn'; retry.textContent = 'Thử lại';
    retry.addEventListener('click', () => loadWorklogHistory({ quiet: true, force: true }));
    stateEl.append(retry);
  }
  stateEl.classList.toggle('hidden', !message);
  stateEl.classList.toggle('is-warning', !!state.historyNotice && !state.historyError);
  stateEl.classList.toggle('is-error', !!state.historyError);
  $('historyResults').setAttribute('aria-busy', String(state.historyLoading));
  if(retainGrid){stateEl.classList.add('hidden');return;}
  if (state.historyLoading || state.historyError || !state.historyLoaded) {
    wrap.innerHTML = '';
    return;
  }
  const total = state.historyItems.reduce((sum, item) => sum + Number(item.minutes || 0), 0);
  const weekly = calendar && state.calendarMode === 'week';
  const visibleWeekDays = weekly ? QuickJiraUi.weekRange($('historyDate').value || vietnamToday()).days : [];
  const count = weekly ? state.historyItems.filter(item => visibleWeekDays.includes(item.date)).length : state.historyItems.length;
  $('historySummary').dataset.reportState = state.historyNotice ? 'partial' : !count ? 'empty' : '';
  $('historySummary').textContent = weekly
    ? `${state.historyNotice ? 'Tạm tính · ' : ''}${count ? count + ' worklog' : 'Chưa có worklog'} · T2–CN · Giờ Việt Nam`
    : `${state.historyNotice ? 'Tạm tính · ' : ''}${state.historyItems.length} worklog · ${calendar ? QuickJiraCalendar.displayDuration(total) : formatHistoryTimeSpent(total)}${calendar ? ' trong tháng' : ' trong ngày'} · Giờ Việt Nam`;
  if (calendar) {
    wrap.innerHTML = '';
    renderWorklogCalendar();
    return;
  }
  wrap.innerHTML = state.historyItems.map(item => `
    <div class="worklog-history-item" data-worklog-id="${escapeHtml(item.id)}" data-key="${escapeHtml(item.key)}">
      <div class="worklog-history-main">
        <div class="worklog-history-time"><strong>${escapeHtml(item.start)}–${escapeHtml(item.end)}</strong><span>${escapeHtml(formatHistoryTimeSpent(item.minutes))}</span></div>
        <div class="worklog-history-key"><strong>${window.QuickJiraIssueIcons?.html(item)||''}${escapeHtml(item.key)}</strong><small>${escapeHtml(item.summary || '')}</small></div>
        ${item.description && item.description !== item.summary ? `<div class="worklog-history-desc">${escapeHtml(item.description)}</div>` : ''}
      </div>
      <div class="worklog-history-actions">
        <button class="soft-btn history-edit-btn" type="button">Sửa</button>
        <button class="history-delete-btn" type="button">Xóa</button>
      </div>
    </div>
  `).join('');
  wrap.querySelectorAll('.worklog-history-item').forEach(row => {
    const item = state.historyItems.find(x => x.id === row.dataset.worklogId && x.key === row.dataset.key);
    row.querySelector('.history-edit-btn')?.addEventListener('click', () => openCorrection(item));
    row.querySelector('.history-delete-btn')?.addEventListener('click', () => deleteHistoryItem(item));
  });
}

async function loadWorklogHistory({ quiet = false, force = false, preserveCorrection = false, calendarSaveReload = false } = {}) {
  if(window.QuickJiraBatch?.active){renderWorklogHistory();return;}
  if (!state.user || (state.calendarMovePending && !calendarSaveReload)) return;
  if (!state.calendarMovePending) resetCalendarInteraction();
  const selectedDate = $('historyDate').value || todayLocal();
  if (!QuickJiraUi.validDate(selectedDate)) return showToast('Vui lòng chọn ngày hợp lệ.');
  const range = state.historyView === 'calendar' ? (state.calendarMode === 'week' ? QuickJiraUi.weekRange(selectedDate) : QuickJiraUi.monthRange(selectedDate)) : { start: selectedDate, end: selectedDate };
  const key = state.historyView === 'calendar' ? '' : $('historyKey').value.trim().toUpperCase();
  const scope = `${state.historyView}|${state.calendarMode}|${range.start}|${range.end}|${key}|${calendarViewedUser?.key||'self'}`;
  const results = $('historyResults');
  const weeklyScroll = $('weeklyCalendar').querySelector('.weekly-scroll');
  const sameScope = scope === state.historyScrollScope;
  const retained=state.historyView==='calendar'&&sameScope&&state.historyLoaded&&!state.historyError;
  let viewportSnapshot=sameScope?(captureCalendarViewport()||state.historyViewportSnapshot):null;
  if(viewportSnapshot)state.historyViewportSnapshot=viewportSnapshot;
  else if(!sameScope)state.historyViewportSnapshot=null;
  const scroll = sameScope ? { top: results.scrollTop, left: results.scrollLeft, weekTop: weeklyScroll?.scrollTop || 0, weekLeft: weeklyScroll?.scrollLeft || 0 } : { top: 0, left: 0, weekTop: 0, weekLeft: 0 };
  const sequence = ++state.historySeq;
  if (!preserveCorrection) closeCorrection({ immediate: true });
  state.historyError = '';
  state.historyNotice = '';
  if(!retained){state.historyItems = [];state.historyLoaded = false;}
  state.historyLoading = true;
  const searchBtn = $('refreshWorklogHistoryBtn');
  searchBtn.disabled = true;
  searchBtn.classList.add('is-loading');
  searchBtn.textContent = 'ĐANG TẢI...';
  renderWorklogHistory();
  try {
    const data = state.historyView === 'calendar' && calendarReadOnly() ? await fetchCalendarViewerHistory(range,force) : await fetchHistoryRange(range, key, force, false, state.historyView==='calendar'&&state.calendarMode==='month');
    if (sequence !== state.historySeq || !state.user) return;
    state.historyItems = Array.isArray(data.items) ? data.items.filter(item => Number(item.minutes) > 0) : [];
    state.historyLoaded = true;
    const notices = [];
    if (data.skipped?.length) notices.push(`${data.skipped.length} task chưa đọc được worklog`);
    if (data.truncated) notices.push(state.historyView === 'calendar' ? 'Đang giới hạn 500 task; chuyển sang Danh sách để tìm theo KEY' : 'Đang giới hạn 500 task; hãy thu hẹp bằng KEY');
    if (data.sourceDetails?.metadataError) notices.push('Một số thông tin task chưa tải được');
    if (data.sourceDetails?.overtimeUnavailable) notices.push(`Chưa xác nhận được Overtime trên Jira cho ${data.sourceDetails.overtimeUnavailable} worklog`);
    state.historyNotice = notices.length ? `Dữ liệu chưa đầy đủ: ${notices.join(' · ')}. ${state.historyView === 'calendar' ? 'Bấm ↻ để tải lại lịch.' : 'Bấm Tìm worklog để tải lại.'}` : '';
    if (!quiet) showToast(`Đã tải ${state.historyItems.length} worklog.`);
  } catch (error) {
    if (sequence !== state.historySeq || !state.user) return;
    state.historyError = error.message || 'Không tải được worklog. Vui lòng thử lại.';
    if (!quiet) showToast(state.historyError);
  } finally {
    if (sequence === state.historySeq) {
      if(retained&&sameScope)viewportSnapshot=captureCalendarViewport()||viewportSnapshot;
      state.historyLoading = false;
      searchBtn.disabled = false;
      searchBtn.classList.remove('is-loading');
      searchBtn.textContent = 'TÌM WORKLOG ĐÃ LOG';
      renderWorklogHistory();
      void loadMonthDayOvertime({force});
      state.historyScrollScope = scope;
      if (!sameScope && state.historyLoaded && !reduceMotionEnabled()) $('historyResults').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      requestAnimationFrame(() => {
        if (sequence !== state.historySeq) return;
        results.scrollTo(scroll.left, scroll.top);
        if(sameScope&&viewportSnapshot)restoreCalendarViewport(viewportSnapshot);
        $('weeklyCalendar').querySelector('.weekly-scroll')?.scrollTo(scroll.weekLeft, scroll.weekTop);
        if (!sameScope && state.historyView === 'calendar' && state.calendarMode === 'week' && window.innerWidth < 900) {
          const heading = $('weeklyCalendar').querySelector(`[data-week-day="${selectedDate}"]`);
          if (heading) results.scrollLeft = Math.max(0, heading.offsetLeft - 60);
        }
      });
    }
  }
}

function setHistoryView(view) {
  if (view !== 'calendar') void exitCalendarFullscreen();
  $('historyOverlay').classList.remove('calendar-options-open');
  if (state.historyView === view && state.historyLoaded) return;
  state.historyView = view;
  renderWorklogHistory();
  void loadWorklogHistory({ quiet: true });
}

function moveHistoryMonth(delta) {
  $('historyDate').value = delta === 0 ? vietnamToday() : state.calendarMode === 'week' ? QuickJiraUi.shiftDate($('historyDate').value || vietnamToday(), delta * 7) : QuickJiraUi.shiftMonth($('historyDate').value || vietnamToday(), delta);
  void loadWorklogHistory({ quiet: true });
}

function syncCalendarViewport() {
  const viewport = window.visualViewport;
  const overlay = $('historyOverlay');
  const hasKeyboard = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) && $('worklogCorrectionDialog').open;
  if (!hasKeyboard) {
    overlay.style.setProperty('--calendar-viewport-height', `${viewport?.height || window.innerHeight}px`);
    overlay.style.setProperty('--calendar-viewport-width', `${viewport?.width || window.innerWidth}px`);
  }
  scheduleWeekFit();
}

function syncCalendarFullscreenButton() {
  const button = $('calendarFullscreenBtn');
  button.setAttribute('aria-pressed', String(state.calendarFullscreen));
  button.setAttribute('aria-label', state.calendarFullscreen ? 'Thoát lịch toàn màn hình' : 'Xem lịch toàn màn hình');
  button.title = button.getAttribute('aria-label');
  $('historyOverlay').classList.toggle('is-calendar-fullscreen', state.calendarFullscreen);
  syncCalendarViewer();
  syncCalendarViewport();
  scheduleWeekFit();
}

async function enterCalendarFullscreen() {
  if (state.calendarFullscreen || state.historyView !== 'calendar') return;
  const sequence = ++state.calendarFullscreenSeq;
  const results = $('historyResults');
  state.calendarScrollBeforeFullscreen = { top: results.scrollTop, left: results.scrollLeft };
  state.calendarFullscreen = true;
  $('historyOverlay').classList.remove('calendar-options-open');
  document.activeElement?.blur?.();
  syncCalendarFullscreenButton();
  $('calendarFullscreenBtn').focus({ preventScroll: true });
  try {
    // Fullscreen the document so native worklog dialogs stay in the same top layer.
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
      if (sequence !== state.calendarFullscreenSeq || !state.calendarFullscreen) {
        if (!state.calendarFullscreen) await document.exitFullscreen?.();
        else state.calendarNativeFullscreen = true;
        return;
      }
      state.calendarNativeFullscreen = true;
    }
  } catch { /* iPhone and restricted contexts still get an edge-to-edge calendar. */ }
  if (sequence !== state.calendarFullscreenSeq || !state.calendarFullscreen) return;
  // Keep the device's current orientation. Resize adapts the layout if the user rotates.
  syncCalendarViewport();
}

async function exitCalendarFullscreen({ nativeEnded = false } = {}) {
  if (!state.calendarFullscreen) return;
  ++state.calendarFullscreenSeq;
  state.calendarFullscreen = false;
  resetCalendarViewer({reload:true});
  const owned = state.calendarNativeFullscreen;
  state.calendarNativeFullscreen = false;
  syncCalendarFullscreenButton();
  if (owned && !nativeEnded && document.fullscreenElement) {
    try { await document.exitFullscreen(); } catch { /* Local immersive mode already closed. */ }
  }
  const scroll = state.calendarScrollBeforeFullscreen;
  requestAnimationFrame(() => { if (!state.calendarFullscreen && scroll) $('historyResults').scrollTo(scroll.left, scroll.top); });
}

function openCorrection(item) {
  if(item?.calendarReadOnly)return openCalendarReadDetails(item);
  if (!item || state.calendarMovePending) return;
  if (calendarIsDraft(item)) { openCalendarSave(); return; }
  closeCorrection({ immediate: true, restoreFocus: false });
  correctionSource = document.activeElement;
  $('correctionWorklogId').value = item.id;
  $('correctionKey').value = item.key;
  $('correctionDate').value = item.date;
  $('correctionStart').value = item.start;
  $('correctionTimeSpent').value = formatHistoryTimeSpent(item.minutes);
  $('correctionTimeSpent')._syncDurationStepper?.();
  correctionInitialOvertime = item.overtimeKnown === false ? null : QuickJiraCalendar.isOvertime(item);
  correctionOvertimeTouched = false;
  $('correctionOvertime').checked = correctionInitialOvertime === true;
  $('correctionOvertime').indeterminate = correctionInitialOvertime === null;
  $('correctionOvertimeScope').textContent = item.legacyOvertime === true && !item.overtime
    ? 'Bản cũ chỉ có nhãn OT trong mô tả. Chọn Overtime và lưu để bật ô Over Time? trên Jira.'
    : 'Đồng bộ ô Over Time? của riêng worklog này trên Jira.';
  syncCorrectionFields();
  $('correctionDescription').value = item.description || item.summary || '';
  $('correctionTitle').textContent = `Sửa ${item.key}`;
  $('correctionMeta').textContent = `${item.start}–${item.end} · ${formatHistoryTimeSpent(item.minutes)}`;
  $('correctionIssueSummary').textContent = item.summary || item.description || 'Không có mô tả công việc';
  $('correctionFeedback').classList.add('hidden');
  $('correctionErrorDetails').classList.add('hidden');
  clearUiAnimation($('worklogCorrectionPanel'));
  $('worklogCorrectionPanel').classList.remove('hidden');
  syncCorrectionPresentation();
  animateCorrection(false);
  // Focus a non-input immediately: opening details must never summon the mobile keyboard.
  $('cancelCorrectionBtn').focus({ preventScroll: true });
}

function syncCorrectionPresentation() {
  const panel = $('worklogCorrectionPanel');
  if (panel.classList.contains('hidden') || panel.classList.contains('qjl-closing')) return;
  const dialog = $('worklogCorrectionDialog');
  if (!dialog.open) {
    dialog.append(panel);
    lockCorrectionBackground();
    dialog.showModal();
  }
  $('correctionTitle').textContent = `Chi tiết worklog · ${$('correctionKey').value}`;
  syncCorrectionViewport();
}

function syncCorrectionViewport() {
  const viewport = window.visualViewport;
  const height = viewport?.height || window.innerHeight;
  const inset = Math.max(0, window.innerHeight - height - (viewport?.offsetTop || 0));
  $('worklogCorrectionDialog').style.setProperty('--correction-vvh', `${height}px`);
  $('worklogCorrectionDialog').style.setProperty('--correction-keyboard-inset', `${inset}px`);
}

function lockCorrectionBackground() {
  listenCorrectionGestures(true);
  if (correctionBackground) return;
  const results = $('historyResults');
  correctionBackground = { top: results.scrollTop, left: results.scrollLeft, inert: $('historyOverlay').inert, summaryInert: $('plannerOverlay').inert, detailTop:$('summaryDetailBody').scrollTop };
  document.documentElement.classList.add('worklog-details-open');
  document.body.classList.add('worklog-details-open');
  $('historyOverlay').inert = true;
  $('plannerOverlay').inert = true;
}

function unlockCorrectionBackground() {
  listenCorrectionGestures(false);
  if (!correctionBackground) return;
  const saved = correctionBackground;
  correctionBackground = null;
  $('historyOverlay').inert = saved.inert;
  $('plannerOverlay').inert = saved.summaryInert;
  document.documentElement.classList.remove('worklog-details-open');
  document.body.classList.remove('worklog-details-open');
  $('historyResults').scrollTo(saved.left, saved.top);
  if($('summaryDetail').open)$('summaryDetailBody').scrollTop=saved.detailTop;
  correctionTouch = null;
}

function animateCorrection(closing, done) {
  const dialog = $('worklogCorrectionDialog');
  const seq = ++correctionMotionSeq;
  // Sample the current frame so rapidly reversing the animation does not jump.
  const current = getComputedStyle(dialog);
  const opacity = closing ? current.opacity : '0';
  const transform = closing ? current.transform : (correctionDesktopQuery.matches ? 'translateY(8px)' : 'translateY(100%)');
  correctionMotion?.cancel();
  correctionMotion = null;
  if (reduceMotionEnabled() || !dialog.animate) { delete dialog.dataset.motion; done?.(); return; }
  dialog.dataset.motion = closing ? 'closing' : 'opening';
  correctionMotion = dialog.animate([
    { opacity, transform },
    { opacity: closing ? 0 : 1, transform: closing ? (correctionDesktopQuery.matches ? 'translateY(8px)' : 'translateY(100%)') : 'translateY(0)' }
  ], { duration: closing ? 190 : 240, easing: closing ? 'cubic-bezier(.4,0,1,1)' : 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
  correctionMotion.finished.then(() => {
    if (seq !== correctionMotionSeq) return;
    correctionMotion?.cancel();
    correctionMotion = null;
    delete dialog.dataset.motion;
    done?.();
  }).catch(() => {});
}

function finishCorrectionClose(job) {
  if (job !== correctionCloseJob) return;
  ++correctionMotionSeq;
  correctionMotion?.cancel(); correctionMotion = null;
  const panel = $('worklogCorrectionPanel'), dialog = $('worklogCorrectionDialog');
  delete dialog.dataset.motion;
  clearUiAnimation(panel);
  panel.classList.add('hidden');
  if (dialog.open) dialog.close();
  dialog.style.transform = ''; dialog.style.opacity = '';
  correctionSheetDrag = null;
  correctionPanelHome.append(panel);
  $('correctionFeedback').classList.add('hidden');
  $('correctionErrorDetails').classList.add('hidden');
  unlockCorrectionBackground();
  correctionCloseJob = null;
  job.resolve();
  if (job.restoreFocus) requestAnimationFrame(() => {
    if (dialog.open) return;
    const source = job.source;
    const summaryTarget=$('summaryDetail').open ? Array.from($('summaryDetailList').querySelectorAll('[data-summary-log]')).find(row=>row.dataset.summaryKey===source?.dataset?.summaryKey&&row.dataset.summaryId===source?.dataset?.summaryId)||$('summaryCloseDetailBtn') : null;
    const target = summaryTarget || (source?.isConnected && source.getClientRects().length ? source : !$('plannerOverlay').classList.contains('hidden') ? $('closePlannerBtn') : $('closeHistoryBtn'));
    target?.focus({ preventScroll: true });
  });
}

function closeCorrection({ restoreFocus = true, immediate = false } = {}) {
  if (correctionCloseJob) {
    const job = correctionCloseJob;
    if (immediate) finishCorrectionClose(job);
    return job.promise;
  }
  const panel = $('worklogCorrectionPanel'), dialog = $('worklogCorrectionDialog');
  if (!dialog.open) {
    clearUiAnimation(panel); panel.classList.add('hidden');
    unlockCorrectionBackground();
    return Promise.resolve();
  }
  const job = { restoreFocus, source: correctionSource };
  job.promise = new Promise(resolve => { job.resolve = resolve; });
  correctionCloseJob = job;
  if (immediate || reduceMotionEnabled()) finishCorrectionClose(job);
  else animateCorrection(true, () => finishCorrectionClose(job));
  return job.promise;
}

// Stop background pan and overscroll chaining on iOS, while allowing vertical
// scrolling inside the dialog or a textarea that can consume the gesture.
function correctionCanScroll(target, deltaY) {
  const dialog = $('worklogCorrectionDialog');
  for (let node = target?.nodeType === 1 ? target : target?.parentElement; node && dialog.contains(node); node = node.parentElement) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
      if (deltaY > 0 && node.scrollTop > 0) return true;
      if (deltaY < 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
    }
    if (node === dialog) break;
  }
  return false;
}

function correctionTouchStart(event){
  if (!$('worklogCorrectionDialog').open || event.touches.length !== 1) { correctionTouch = null; return; }
  const touch = event.touches[0], bounds = $('worklogCorrectionDialog').getBoundingClientRect();
  correctionTouch = { x: touch.clientX, y: touch.clientY, outside: touch.clientX < bounds.left || touch.clientX > bounds.right || touch.clientY < bounds.top || touch.clientY > bounds.bottom };
}
function correctionTouchMove(event){
  const dialog = $('worklogCorrectionDialog');
  if (correctionSheetDrag) { event.preventDefault(); return; }
  if (!dialog.open || event.touches.length !== 1 || !correctionTouch) return;
  const touch = event.touches[0], dx = touch.clientX - correctionTouch.x, dy = touch.clientY - correctionTouch.y;
  const outside = correctionTouch.outside;
  correctionTouch = { x: touch.clientX, y: touch.clientY, outside };
  if (outside || !dialog.contains(event.target) || dialog.dataset.motion === 'closing' || Math.abs(dx) > Math.abs(dy) || (Math.abs(dy) > 0 && !correctionCanScroll(event.target, dy))) {
    if (event.cancelable) event.preventDefault();
  }
}
function correctionWheel(event){
  const dialog = $('worklogCorrectionDialog');
  if (!dialog.open) return;
  const bounds = dialog.getBoundingClientRect();
  const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  if (outside || !dialog.contains(event.target) || dialog.dataset.motion === 'closing' || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !correctionCanScroll(event.target, -event.deltaY)) event.preventDefault();
}

function listenCorrectionGestures(enabled){
  const bindings=[['touchstart',correctionTouchStart,true],['touchmove',correctionTouchMove,false],['wheel',correctionWheel,false]];
  for(const [type,handler,passive] of bindings){
    if(enabled)document.addEventListener(type,handler,{capture:true,passive});
    else document.removeEventListener(type,handler,true);
  }
}

function setupCorrectionSheetDrag() {
  const header = $('worklogCorrectionPanel').querySelector('.correction-head'), dialog = $('worklogCorrectionDialog');
  header.addEventListener('pointerdown', event => {
    if (correctionDesktopQuery.matches || !dialog.open || dialog.dataset.motion === 'closing' || event.target.closest('button, input, textarea, select, a')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    correctionMotion?.cancel(); correctionMotion = null;
    correctionSheetDrag = { id: event.pointerId, start: event.clientY, delta: 0 };
    try { header.setPointerCapture(event.pointerId); } catch {}
  });
  header.addEventListener('pointermove', event => {
    const drag = correctionSheetDrag;
    if (!drag || drag.id !== event.pointerId) return;
    event.preventDefault(); drag.delta = Math.max(0, event.clientY - drag.start);
    dialog.style.transform = `translateY(${drag.delta}px)`;
    dialog.style.opacity = String(Math.max(.3, 1 - drag.delta / 900));
  });
  const finish = event => {
    const drag = correctionSheetDrag;
    if (!drag || drag.id !== event.pointerId) return;
    correctionSheetDrag = null;
    try { header.releasePointerCapture(event.pointerId); } catch {}
    if (event.type !== 'pointercancel' && drag.delta >= 100) { void closeCorrection(); return; }
    const motion = reduceMotionEnabled() ? null : dialog.animate([
      { transform: dialog.style.transform || 'translateY(0)', opacity: dialog.style.opacity || '1' },
      { transform: 'translateY(0)', opacity: 1 }
    ], { duration: 160, easing: 'ease-out' });
    dialog.style.transform = ''; dialog.style.opacity = '';
    if (motion) { correctionMotion = motion; motion.finished.then(() => { if (correctionMotion === motion) { motion.cancel(); correctionMotion = null; } }).catch(() => {}); }
  };
  header.addEventListener('pointerup', finish); header.addEventListener('pointercancel', finish);
}

function showCorrectionFeedback(message, details) {
  $('correctionFeedback').textContent = message;
  $('correctionFeedback').classList.remove('hidden');
  const extra = $('correctionErrorDetails');
  const stages = { bootstrapWorklogForm: 'Đọc trang Jira và token mở form', readWorklogForm: 'Đọc form sửa WorklogPRO', readOvertimeAttribute: 'Đọc danh sách thuộc tính Overtime', readOvertime: 'Đọc Overtime của worklog', updateOvertime: 'Lưu Overtime', verifyOvertime: 'Xác nhận Overtime sau lưu', updateWorklog: 'Lưu thông tin worklog', verifyWorklog: 'Xác nhận thông tin sau lưu' };
  const lines = details && typeof details === 'object' ? [
    details.code ? `Mã: ${details.code}` : '',
    details.stage ? `Bước: ${stages[details.stage] || details.stage}` : '',
    details.status ? `HTTP: ${details.status}` : '',
    details.endpoint ? `${details.method || ''} ${details.endpoint}`.trim() : '',
    details.jiraMessage ? `Jira: ${details.jiraMessage}` : '',
    details.xsrfRejected ? 'Jira báo lỗi kiểm tra XSRF của yêu cầu.' : '',
    details.authenticationUnrecognized ? 'Jira chưa nhận diện được tài khoản trong yêu cầu này.' : '',
    details.reauthenticate ? 'Cần đăng xuất và đăng nhập lại để cập nhật phiên WorklogPRO.' : ''
  ].filter(Boolean) : [];
  $('correctionErrorText').textContent = lines.join('\n');
  extra.classList.toggle('hidden', !lines.length); extra.open = false;
  $('correctionFeedback').scrollIntoView({ block: 'nearest' });
}

function syncCorrectionFields() {
  $('keepCorrectionOvertimeBtn').classList.toggle('hidden', !correctionOvertimeTouched || $('correctionOvertime').checked === correctionInitialOvertime);
  const minutes = QuickJiraUi.durationMinutes($('correctionTimeSpent').value);
  document.querySelectorAll('.correction-preset-btn').forEach(button => {
    const active = QuickJiraUi.durationMinutes(button.dataset.time) === minutes;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $('correctionTimeSpent')._syncDurationStepper?.();
  $('correctionOvertimeHint').textContent = correctionInitialOvertime === null && !correctionOvertimeTouched
    ? 'Chưa đọc được Overtime. Vẫn sửa được ngày, giờ và mô tả; giữ nguyên công tắc nếu không đổi OT.'
    : 'Đổi công tắc để cập nhật Overtime cho worklog đã log; không tự thay đổi giờ bắt đầu.';
}

async function saveCorrection() {
  const payload = {
    key: $('correctionKey').value,
    worklogId: $('correctionWorklogId').value,
    date: $('correctionDate').value,
    start: $('correctionStart').value,
    timeSpent: $('correctionTimeSpent').value.trim(),
    description: $('correctionDescription').value.trim(),
    overtime: $('correctionOvertime').checked,
    updateOvertime: correctionOvertimeTouched && $('correctionOvertime').checked !== correctionInitialOvertime
  };
  if (!validateDurationFields($('worklogCorrectionPanel'))) return;
  if (!QuickJiraUi.validDate(payload.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.start)) return showCorrectionFeedback('Vui lòng chọn ngày và giờ bắt đầu hợp lệ.');
  if (!payload.description) return showCorrectionFeedback('Mô tả không được để trống.');
  $('correctionFeedback').classList.add('hidden');
  $('correctionErrorDetails').classList.add('hidden');
  const btn = $('saveCorrectionBtn');
  btn.disabled = true;
  btn.textContent = 'ĐANG LƯU...';
  $('keepCorrectionOvertimeBtn').disabled = true;
  try {
    const result = await api('/api?action=worklog-correction', { method: 'PATCH', body: JSON.stringify(payload) });
    if (result.worklogVerified !== true || (payload.updateOvertime && result.overtimeVerified !== true)) {
      const unverified = new Error('Jira chưa xác nhận được nội dung vừa sửa. Hãy cập nhật app và tải lại lịch/Jira để kiểm tra trước khi lưu lại.');
      unverified.details = { resultUnknown: true };
      throw unverified;
    }
    showToast(payload.updateOvertime ? 'Đã lưu worklog và xác nhận Overtime trên Jira.' : 'Đã lưu chỉnh sửa worklog trên Jira.');
    const original=state.historyItems.find(x=>x.key===payload.key&&String(x.id)===String(payload.worklogId));
    const local=!!original&&state.historyView==='calendar'&&!$('historyOverlay').classList.contains('hidden');
    if(local){const seconds=result.timeSpentSeconds??result.minutes*60,patched={...QuickJiraDrafts.preview(original,{date:result.date,start:result.start,targetSeconds:seconds}),description:result.description,started:result.started||`${result.date}T${result.start}:00.000+0700`,...(result.overtimeKnown?{overtime:result.overtime,overtimeKnown:true}:{})};state.historyItems=state.historyItems.map(x=>x===original?patched:x);}
    invalidateHistoryCache({preserveHistory:local});
    invalidateDayAuditCache();
    if(!local||payload.updateOvertime||original.date!==result.date||Number(original.timeSpentSeconds??original.minutes*60)!==Number(result.timeSpentSeconds??result.minutes*60))void refreshDashboard({ force: true });
    await closeCorrection();
    if(local){state.historyItems=calendarVisibleItems(state.historyItems);renderWorklogHistory();void refreshCalendarSavedView();}
    else if (!$('historyOverlay').classList.contains('hidden')) await loadWorklogHistory({ quiet: true, force: true });
  } catch (error) {
    if (error.details?.resultUnknown) {
      invalidateHistoryCache();
      invalidateDayAuditCache();
      void loadWorklogHistory({ quiet: true, force: true, preserveCorrection: true });
    }
    showCorrectionFeedback(error.message, { ...error.details, code: error.code });
  } finally {
    btn.disabled = false;
    btn.textContent = 'LƯU CHỈNH SỬA';
    $('keepCorrectionOvertimeBtn').disabled = false;
  }
}

async function deleteHistoryItem(item) {
  if (!item || state.calendarMovePending) return;
  if (calendarIsDraft(item)) { openCalendarSave(); return; }
  if (!confirm(`Xóa worklog ${item.key} ${item.start}–${item.end}?`)) return;
  try {
    await api('/api?action=worklog-correction', { method: 'DELETE', body: JSON.stringify({ key: item.key, worklogId: item.id }) });
    showToast('Đã xóa worklog trên Jira.');
    invalidateHistoryCache();
    invalidateDayAuditCache();
    void refreshDashboard({ force: true });
    if ($('correctionWorklogId').value === item.id) await closeCorrection();
    if (!$('historyOverlay').classList.contains('hidden')) await loadWorklogHistory({ quiet: true, force: true });
  } catch (error) {
    showCorrectionFeedback(error.message);
  }
}

async function deleteCurrentCorrection() {
  const item = [...state.historyItems, ...state.summary.items].find(x => x.id === $('correctionWorklogId').value && x.key === $('correctionKey').value);
  await deleteHistoryItem(item);
}


function parseTimeSpentClient(value) {
  const raw = String(value || '').trim().toLowerCase().replace(/,/g, '.');
  if (!raw) return 0;
  if (/^\d+(\.\d+)?h$/.test(raw)) return Math.round(Number(raw.slice(0, -1)) * 60);
  if (/^\d+m$/.test(raw)) return Number(raw.slice(0, -1));
  const compact = raw.replace(/\s+/g, '');
  const match = compact.match(/^(?:(\d+)h)?(?:(\d+)m)?$/);
  if (match && (match[1] || match[2])) return Number(match[1] || 0) * 60 + Number(match[2] || 0);
  if (/^\d+$/.test(raw)) return Number(raw) * 60;
  return 0;
}

function updateSingleCapacity() {
  const date = $('date')?.value || '';
  if ($('singleLogWeekday')) $('singleLogWeekday').textContent = logWeekday(date);
  const holiday = QuickJiraWorkHolidays.name(date);
  if ($('singleHolidayHint')) $('singleHolidayHint').textContent = holiday ? holiday + ' · Ngày nghỉ; vẫn cho phép log thủ công.' : state.holidayShiftedFrom ? 'Tự bỏ qua ngày nghỉ ' + state.holidayShiftedFrom + '; ngày log dự kiến: ' + date + '.' : '';
  const regularDraft = $('overtime')?.checked === true ? 0 : parseTimeSpentClient($('timeSpent')?.value || '');
  const overtimeDraft = $('overtime')?.checked === true ? parseTimeSpentClient($('timeSpent')?.value || '') : 0;
  const capacityReady = state.singleCapacity.date === date && !state.singleCapacity.loading && !state.singleCapacity.error;
  const alreadyRegular = capacityReady ? Number(state.singleCapacity.regularLoggedMinutes || 0) : 0;
  const projected = alreadyRegular + regularDraft;
  const weekend = !QuickJiraWorkHolidays.isWorkingDay(date);

  if ($('singleRegularDraft')) $('singleRegularDraft').textContent = minutesLabel(regularDraft);
  if ($('singleAlreadyLogged')) $('singleAlreadyLogged').textContent = capacityReady ? minutesLabel(alreadyRegular) : (state.singleCapacity.loading ? '...' : '—');
  if ($('singleCapacityProjected')) $('singleCapacityProjected').textContent = capacityReady ? `${minutesLabel(projected)}${weekend ? '' : ' / 8h'}` : 'Đang kiểm tra...';

  const bar = $('singleCapacityBar');
  if (bar) bar.style.width = `${capacityReady ? Math.min(100, Math.max(0, projected / 480 * 100)) : 0}%`;
  const capacityCard = $('singleCapacityCard');
  const status = $('singleCapacityStatus');
  capacityCard?.classList.toggle('is-weekend', weekend);
  if (capacityCard) capacityCard.classList.toggle('is-loading', state.singleCapacity.loading);
  if (capacityCard) capacityCard.classList.toggle('is-complete', capacityReady && !weekend && projected === 480);
  if (capacityCard) capacityCard.classList.toggle('is-over', capacityReady && projected > 480);
  if (status) {
    if (state.singleCapacity.loading) status.textContent = 'Đang đọc số giờ đã log trên Jira...';
    else if (state.singleCapacity.error) status.textContent = 'Chưa đọc được giờ đã log; hệ thống vẫn kiểm tra lại khi bấm Log.';
    else if (!capacityReady) status.textContent = 'Chưa có dữ liệu giờ đã log.';
    else if (weekend && projected <= 480) status.textContent = '';
    else if (projected < 480) status.textContent = `Còn thiếu ${minutesLabel(480 - projected)} để đủ 8h.`;
    else if (projected === 480) status.textContent = 'Đã đủ 8h giờ làm việc.';
    else status.textContent = `Vượt ${minutesLabel(projected - 480)} so với 8h. Hãy giảm thời lượng hoặc dùng Tự động phân bổ.`;
  }
  const overtimeEl = $('singleOvertimeDraft');
  if (overtimeEl) {
    overtimeEl.textContent = overtimeDraft > 0 ? `OT đang nhập: ${minutesLabel(overtimeDraft)} (không tính vào mốc 8h).` : '';
    overtimeEl.classList.toggle('hidden', overtimeDraft <= 0);
  }

  const capacityOver = capacityReady && projected > 480;
  if ($('logBtn')) $('logBtn').disabled = state.submitInFlight || capacityOver;
  if ($('logNextBtn')) $('logNextBtn').disabled = state.submitInFlight || capacityOver;
}

async function loadSingleCapacity() {
  const date = $('date')?.value || getSessionLogDate();
  if (!validLocalDate(date) || $('worklogCard')?.classList.contains('hidden')) return;
  const seq = ++state.singleCapacitySeq;
  state.singleCapacity = { date, regularLoggedMinutes: 0, loading: true, error: '' };
  updateSingleCapacity();
  try {
    const data = await fetchDayAudit(date);
    if (seq !== state.singleCapacitySeq || $('date')?.value !== date) return;
    state.singleCapacity = {
      date,
      regularLoggedMinutes: Number(data.regularOccupiedMinutes ?? data.occupiedMinutes ?? 0),
      loading: false,
      error: ''
    };
  } catch (error) {
    if (seq !== state.singleCapacitySeq || $('date')?.value !== date) return;
    state.singleCapacity = { date, regularLoggedMinutes: 0, loading: false, error: error?.message || 'Không đọc được giờ đã log.' };
  }
  updateSingleCapacity();
}

function singleCapacityExceeded() {
  const date = $('date')?.value || '';
  const ready = state.singleCapacity.date === date && !state.singleCapacity.loading && !state.singleCapacity.error;
  if (!ready || $('overtime')?.checked === true) return false;
  return Number(state.singleCapacity.regularLoggedMinutes || 0) + parseTimeSpentClient($('timeSpent')?.value || '') > 480;
}

function renderBulkSelection() {}

function resetBulkState({ animate = false } = {}) {
  const card = $('bulkCard');
  const wasOpen = card && !card.classList.contains('hidden');
  state.bulkMode = false;
  state.bulkSelectedKeys.clear();
  state.bulkDrafts.clear();
  state.bulkCapacitySeq += 1;
  state.bulkCapacity = { date: '', regularLoggedMinutes: 0, loading: false, error: '' };
  state.bulkCapacityPromise = null;
  state.bulkAllocation = { autoApplied: false, userEdited: false, remainingMinutes: 0, message: '' };
  const finish = () => {
    if (card) card.classList.add('hidden');
    if (wasOpen) {
      closeMobileEditor();
      closeDesktopEditor();
    }
  };
  if (wasOpen && animate) hideAnimated(card, finish);
  else finish();
}

let bulkHelpOwner='',bulkHelpFlight=null;
function bulkHelpAccountKey(user=state.user){const id=user?.username||user?.accountId||user?.key||user?.name;return id?'qjl:bulk-help:v1:'+encodeURIComponent(String(id).trim().toLowerCase()):'';}
function bulkHelpHidden(){try{const key=bulkHelpAccountKey();return !!key&&localStorage.getItem(key)==='1';}catch{return false;}}
function resetBulkHelpMotion(){
 const flight=bulkHelpFlight;bulkHelpFlight=null;
 flight?.animation?.cancel();$('bulkAllocationHelpDialog').classList.remove('is-help-closing');
}
function bulkHelpFrames(dialog,target){
 const from=dialog.getBoundingClientRect(),to=target.getBoundingClientRect();
 const visible=to.width>0&&to.height>0&&to.top>=0&&to.bottom<=innerHeight&&to.left>=0&&to.right<=innerWidth;
 const dx=visible?to.x+to.width/2-from.x-from.width/2:0,dy=visible?to.y+to.height/2-from.y-from.height/2:0;
 return [{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(${visible?Math.min(1,to.width/from.width):.92},${visible?Math.min(1,to.height/from.height):.92})`,opacity:0}];
}
async function openBulkHelp(event){
 resetBulkHelpMotion();
 bulkHelpOwner=bulkHelpAccountKey();$('bulkHelpHide').checked=bulkHelpHidden();
 const dialog=$('bulkAllocationHelpDialog');$('bulkAllocationHelpBtn').classList.remove('is-help-returned');
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('.bulk-help-body').scrollTop=0;
 if(event?.currentTarget!==$('bulkAllocationHelpBtn')||reduceMotionEnabled()||typeof dialog.animate!=='function')return;
 const flight={animation:null,opening:true};bulkHelpFlight=flight;
 flight.animation=dialog.animate(bulkHelpFrames(dialog,$('bulkAllocationHelpBtn')).reverse(),{duration:380,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
 try{await flight.animation.finished;}catch{}
 if(bulkHelpFlight===flight)resetBulkHelpMotion();
}
async function finishBulkHelp(event,remember=true){
 const dialog=$('bulkAllocationHelpDialog'),target=$('bulkAllocationHelpBtn');
 if(!dialog.open||bulkHelpFlight&&!bulkHelpFlight.opening)return;
 if(bulkHelpFlight?.opening)resetBulkHelpMotion();
 const key=bulkHelpAccountKey();
 if(remember&&key&&key===bulkHelpOwner)try{if($('bulkHelpHide').checked)localStorage.setItem(key,'1');else localStorage.removeItem(key);}catch{showToast('Chưa lưu được lựa chọn trên thiết bị này; hướng dẫn sẽ hiện lại lần sau.');}
 const flight={animation:null};bulkHelpFlight=flight;
 if(!reduceMotionEnabled()&&typeof dialog.animate==='function'){
  dialog.classList.add('is-help-closing');
  flight.animation=dialog.animate(bulkHelpFrames(dialog,target),{duration:380,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
  try{await flight.animation.finished;}catch{}
 }
 if(bulkHelpFlight!==flight)return;
 resetBulkHelpMotion();dialog.close();bulkHelpOwner='';
 if(key===bulkHelpAccountKey()&&!$('bulkCard').classList.contains('hidden')){
  target.focus({preventScroll:true});if(!reduceMotionEnabled())target.classList.add('is-help-returned');
 }
}
function openBulkAll() {
  const issues = QuickJiraBatchPlan.orderItems(state.filterIssues);
  if (!issues.length) {
    showToast('Không có Sub-task chưa logwork để Log tất cả.');
    return;
  }
  $('bulkAutoAllocate').checked = false;
  state.bulkSelectedKeys.clear();
  state.bulkDrafts.clear();
  for (const issue of issues) {
    const key = String(issue.key || '').trim().toUpperCase();
    if (!key) continue;
    state.bulkSelectedKeys.add(key);
    state.bulkDrafts.set(key, {
      key,
      project: issue.project || key.split('-')[0] || '',
      summary: issue.summary || '',
      created: issue.created || '',
      issueId: issue.id || '',
      timeSpent: '1h',
      description: issue.summary || '',
      overtime: false,
      autoAllocated: false
    });
  }
  state.bulkAllocation = {
    autoApplied: false,
    userEdited: false,
    remainingMinutes: 0,
    message: ''
  };
  const date = setSessionLogDate($('date').value || getSessionLogDate());
  $('bulkDate').value = date;
  $('bulkWeek').value = date;syncBulkWeekOptions();
  $('worklogCard').classList.add('hidden');
  document.body.classList.remove('single-log-open');
  $('resultCard').classList.add('hidden');
  renderBulkItems();
  showAnimated($('bulkCard'));
  const openedAsSheet = openMobileEditor('bulkCard');
  const openedAsDesktopModal = openDesktopEditor('bulkCard');
  if (!openedAsSheet && !openedAsDesktopModal) $('bulkCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  // Hiển thị Bulk ngay với mặc định 1h/Sub-task; day-audit chạy nền và không chặn thao tác.
  setTimeout(() => { void loadBulkCapacity(); }, 0);
  if(!bulkHelpHidden())openBulkHelp();
}
function bulkDraftList() {
  return [...state.bulkSelectedKeys].map(key => state.bulkDrafts.get(key)).filter(Boolean);
}

function markBulkUserEdited() {
  state.bulkAllocation.userEdited = true;
  state.bulkAllocation.message = '';
}

function bulkCapacityReady() {
  const date = $('bulkDate')?.value || '';
  return state.bulkCapacity.date === date && !state.bulkCapacity.loading && !state.bulkCapacity.error;
}

function applyBulkSmartAllocation({ force = false } = {}) {
  if (!bulkCapacityReady()) return false;
  if (!QuickJiraWorkHolidays.isWorkingDay($('bulkDate').value)) {
    state.bulkAllocation.message = 'Ngày nghỉ: không tự phân bổ. Chọn ngày khác hoặc kéo tay trên lịch xem trước.';
    updateBulkTotal(); return false;
  }
  if (!force && (state.bulkAllocation.autoApplied || state.bulkAllocation.userEdited)) return false;
  const items = bulkDraftList();
  const targets = QuickJiraBatchPlan.orderItems(items.filter(item => item.overtime !== true));
  if (!targets.length) return false;

  const alreadyRegular = Number(state.bulkCapacity.regularLoggedMinutes || 0);
  const remaining = Math.max(0, 480 - alreadyRegular);
  if (remaining <= 0) {
    state.bulkAllocation = {
      autoApplied: false,
      userEdited: false,
      remainingMinutes: 0,
      message: ''
    };
    updateBulkTotal();
    return true;
  }

  const allocator = globalThis.QJLAllocation;
  if (!allocator?.allocateRegularMinutes || !allocator?.formatTimeSpent) return false;
  const allocations = allocator.allocateRegularMinutes(remaining, targets.length);

  targets.forEach((item, index) => {
    item.timeSpent = allocator.formatTimeSpent(allocations[index] || 0);
    item.autoAllocated = true;
  });

  state.bulkAllocation = {
    autoApplied: true,
    userEdited: false,
    remainingMinutes: remaining,
    message: 'Đã tự phân bổ'
  };
  renderBulkItems();
  return true;
}

function bulkPeriodMode() { return document.querySelector('input[name="bulkPeriod"]:checked')?.value || 'day'; }
function bulkAutoMode() { return $('bulkAutoAllocate')?.checked === true; }
function bulkAllocationDate() { return bulkPeriodMode() === 'week' ? $('bulkWeek').value : $('bulkDate').value; }
function syncBulkWeekOptions() {
  if(!$('bulkWeek').value) $('bulkWeek').value=$('bulkDate').value || getSessionLogDate();
  const days=QuickJiraBatchPlan.days($('bulkWeek').value,'week');
  const sunday=new Date(days[0]+'T12:00:00Z');sunday.setUTCDate(sunday.getUTCDate()+6);
  const fmt=value=>value.slice(8,10)+'/'+value.slice(5,7)+'/'+value.slice(0,4);
  $('bulkWeekRange').textContent=fmt(days[0])+' – '+fmt(sunday.toISOString().slice(0,10));
}
function syncBulkAllocationControls() {
  const week = bulkPeriodMode() === 'week', auto = bulkAutoMode();
  const anchor = week ? $('bulkWeek').value : $('bulkDate').value;
  if (anchor && $('bulkHolidayHint')) {
    const holidayDates = QuickJiraBatchPlan.days(anchor,week?'week':'day').filter(day=>QuickJiraWorkHolidays.isHoliday(day));
    $('bulkHolidayHint').textContent = holidayDates.length ? 'Tự bỏ qua ngày nghỉ: ' + holidayDates.join(', ') + (week ? '. Có thể kéo tay vào ngày nghỉ trong lịch xem trước.' : '. Lịch nháp sẽ chuyển sang ' + QuickJiraWorkHolidays.automaticDay(anchor) + '; vẫn có thể kéo tay chỉnh lại.') : 'Tự phân bổ bỏ qua ngày nghỉ; kéo thả thủ công vẫn được phép.';
  }
  $('bulkDayField').hidden = week; $('bulkDate').disabled = week;
  $('bulkWeekField').hidden = !week;
  if(week) syncBulkWeekOptions();
  $('bulkCard').classList.toggle('is-auto-mode',auto);
  document.querySelectorAll('#bulkItems .bulk-time').forEach(el=>{el.disabled=auto;el.required=!auto;});
}
function updateBulkTotal() {
  const items = bulkDraftList();
  const total = items.reduce((sum, item) => sum + parseTimeSpentClient(item.timeSpent), 0);
  const regularDraft = items.filter(item => item.overtime !== true).reduce((sum, item) => sum + parseTimeSpentClient(item.timeSpent), 0);
  const overtimeDraft = Math.max(0, total - regularDraft);
  const date = $('bulkDate')?.value || '';
  const capacityReady = state.bulkCapacity.date === date && !state.bulkCapacity.loading && !state.bulkCapacity.error;
  const alreadyRegular = capacityReady ? Number(state.bulkCapacity.regularLoggedMinutes || 0) : 0;
  const projected = alreadyRegular + regularDraft;
  const weekend = !QuickJiraWorkHolidays.isWorkingDay(date);

  $('bulkLogWeekday').textContent = logWeekday(date);
  syncBulkAllocationControls();
  if(!window.QuickJiraBatch?.running) $('bulkLogBtn').textContent = 'Xem trước logwork';
  $('bulkCapacityCard').classList.toggle('hidden', bulkPeriodMode() === 'week');
  $('bulkTotal').textContent = minutesLabel(total);
  if ($('bulkSelectionCount')) $('bulkSelectionCount').textContent = `${items.length}/${state.filterIssues.length} Sub-task`;
  if ($('bulkRegularDraft')) $('bulkRegularDraft').textContent = minutesLabel(regularDraft);
  if ($('bulkAlreadyLogged')) $('bulkAlreadyLogged').textContent = capacityReady ? minutesLabel(alreadyRegular) : (state.bulkCapacity.loading ? '...' : '—');
  if ($('bulkCapacityProjected')) $('bulkCapacityProjected').textContent = capacityReady ? `${minutesLabel(projected)}${weekend ? '' : ' / 8h'}` : 'Đang kiểm tra...';

  const bar = $('bulkCapacityBar');
  if (bar) bar.style.width = `${capacityReady ? Math.min(100, Math.max(0, projected / 480 * 100)) : 0}%`;
  const capacityCard = $('bulkCapacityCard');
  const status = $('bulkCapacityStatus');
  capacityCard?.classList.toggle('is-weekend', weekend);
  if (capacityCard) capacityCard.classList.toggle('is-loading', state.bulkCapacity.loading);
  if (capacityCard) capacityCard.classList.toggle('is-complete', capacityReady && !weekend && projected === 480);
  if (capacityCard) capacityCard.classList.toggle('is-over', capacityReady && projected > 480);
  if (status) {
    if (state.bulkCapacity.loading) status.textContent = 'Đang đọc số giờ đã log trên Jira...';
    else if (state.bulkCapacity.error) status.textContent = 'Chưa đọc được giờ đã log; hệ thống vẫn kiểm tra lại khi bấm Log.';
    else if (!capacityReady) status.textContent = 'Chưa có dữ liệu giờ đã log.';
    else if (weekend && projected <= 480) status.textContent = '';
    else if (projected < 480) status.textContent = `Còn thiếu ${minutesLabel(480 - projected)} để đủ 8h.`;
    else if (projected === 480) status.textContent = 'Đã đủ 8h giờ làm việc.';
    else status.textContent = `Vượt ${minutesLabel(projected - 480)} so với 8h. Hãy giảm thời lượng hoặc dùng Tự động phân bổ.`;
  }
  const overtimeEl = $('bulkOvertimeDraft');
  if (overtimeEl) {
    overtimeEl.textContent = overtimeDraft > 0 ? `OT ${minutesLabel(overtimeDraft)}` : '';
    overtimeEl.classList.toggle('hidden', overtimeDraft <= 0);
  }

  $('bulkLogBtn').disabled = state.bulkSubmitInFlight || window.QuickJiraBatch?.running || !items.length || (!bulkAutoMode() && items.some(item => parseTimeSpentClient(item.timeSpent) <= 0));

}

async function loadBulkCapacity({ force = false } = {}) {
  const date = $('bulkDate')?.value || getSessionLogDate();
  if (!validLocalDate(date)) return false;
  if (!force && bulkCapacityReady()) return true;
  if (!force && state.bulkCapacity.loading && state.bulkCapacity.date === date && state.bulkCapacityPromise) {
    return state.bulkCapacityPromise;
  }

  const seq = ++state.bulkCapacitySeq;
  state.bulkCapacity = { date, regularLoggedMinutes: 0, loading: true, error: '' };
  updateBulkTotal();

  let promise;
  promise = (async () => {
    try {
      const data = await fetchDayAudit(date);
      if (seq !== state.bulkCapacitySeq || $('bulkDate')?.value !== date) return false;
      state.bulkCapacity = {
        date,
        regularLoggedMinutes: Number(data.regularOccupiedMinutes ?? data.occupiedMinutes ?? 0),
        loading: false,
        error: ''
      };
      // V1.7.2: chỉ cập nhật tiến độ; tuyệt đối không tự thay TimeSpent khi mở Bulk.
      updateBulkTotal();
      return true;
    } catch (error) {
      if (seq !== state.bulkCapacitySeq || $('bulkDate')?.value !== date) return false;
      state.bulkCapacity = { date, regularLoggedMinutes: 0, loading: false, error: error?.message || 'Không đọc được giờ đã log.' };
      updateBulkTotal();
      return false;
    } finally {
      if (state.bulkCapacityPromise === promise) state.bulkCapacityPromise = null;
    }
  })();

  state.bulkCapacityPromise = promise;
  return promise;
}

async function requestBulkSmartAllocation() {
  if (!bulkDraftList().some(x=>x.overtime)) return window.QuickJiraBatch?.prepare();
  if (state.bulkSubmitInFlight || state.submitInFlight) return;
  const btn = $('bulkRedistributeBtn');
  const originalText = btn?.textContent || 'TỰ ĐỘNG PHÂN BỔ';
  if (btn) {
    btn.dataset.loading = '1';
    btn.disabled = true;
    btn.textContent = 'ĐANG TÍNH...';
  }

  try {
    if (!bulkCapacityReady()) {
      const ok = await loadBulkCapacity({ force: Boolean(state.bulkCapacity.error) });
      if (!ok || !bulkCapacityReady()) {
        showToast('Chưa đọc được số giờ đã log trên Jira. Vui lòng thử lại.');
        return;
      }
    }
    state.bulkAllocation.userEdited = false;
    state.bulkAllocation.autoApplied = false;
    if (!applyBulkSmartAllocation({ force: true })) {
      showToast('Chưa thể tự động phân bổ thời lượng cho danh sách hiện tại.');
    } else {
      showToast('Đã tự động phân bổ thời lượng.');
    }
  } finally {
    if (btn) {
      delete btn.dataset.loading;
      btn.textContent = originalText;
    }
    updateBulkTotal();
  }
}

function renderBulkItems() {
  const wrap = $('bulkItems');
  const items = bulkDraftList();
  if (!items.length) {
    wrap.innerHTML = '<div class="filter-state">Chưa có issue nào trong Bulk Logwork.</div>';
    updateBulkTotal();
    return;
  }
  wrap.innerHTML = items.map((item, index) => `
    <div class="bulk-item${item.autoAllocated ? ' is-auto-allocated' : ''}" data-key="${escapeHtml(item.key)}">
      <div class="bulk-item-head">
        <div class="bulk-item-title">
          <strong>${window.QuickJiraIssueIcons?.html(state.filterIssues.find(i=>i.key===item.key)||{isSubtask:true})||''}${index + 1}. ${escapeHtml(item.key)}${item.autoAllocated ? '<span class="auto-time-badge">AUTO</span>' : ''}</strong>
          <span title="${escapeHtml(item.summary || 'Chưa có tên công việc')}">${escapeHtml(item.summary || 'Chưa có tên công việc')}</span>
          </div>
        <button class="bulk-remove-btn" type="button" aria-label="Bỏ ${escapeHtml(item.key)} khỏi danh sách log" title="Bỏ Sub-task này">×</button>
      </div>
      <div class="bulk-item-fields">
        <label class="bulk-time-field">
          <span>TimeSpent</span>
          <input class="bulk-time" value="${escapeHtml(item.timeSpent || '')}" placeholder="VD: 1h" inputmode="text" required />
        </label>
        <label class="overtime-toggle bulk-ot-toggle" title="Overtime">
          <input class="bulk-overtime" aria-label="Overtime ${escapeHtml(item.key)}" type="checkbox" ${item.overtime ? 'checked' : ''} />
          <span class="overtime-control" aria-hidden="true"></span>
          <span class="overtime-copy"><strong>OT</strong></span>
        </label>
        <div class="bulk-preset-row" role="group" aria-label="Thời lượng nhanh ${escapeHtml(item.key)}">
          ${['30m', '1h', '2h', '3h', '4h'].map(value => `<button class="bulk-preset-btn${String(item.timeSpent || '') === value ? ' active' : ''}" type="button" data-time="${value}">${value}</button>`).join('')}
        </div>
        <label class="bulk-ot-start-field${item.overtime ? '' : ' hidden'}">Xếp từ giờ (tùy chọn)
          <input class="bulk-ot-start" type="time" value="${escapeHtml(item.overtimeStart || '')}" />
        </label>
        <details class="bulk-description-details">
          <summary>Sửa mô tả <span>${escapeHtml((item.description || item.summary || '').slice(0, 72))}${(item.description || item.summary || '').length > 72 ? '…' : ''}</span></summary>
          <label class="bulk-description-field">Mô tả<textarea class="bulk-description" rows="2">${escapeHtml(item.description || item.summary || '')}</textarea></label>
        </details>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.bulk-item').forEach(row => {
    const key = row.dataset.key || '';
    const draft = state.bulkDrafts.get(key);
    const bulkTimeInput = row.querySelector('.bulk-time');
    const syncBulkPresetState = () => {
      const current = String(bulkTimeInput?.value || '').trim();
      row.querySelectorAll('.bulk-preset-btn').forEach(button => {
        button.classList.toggle('active', QuickJiraUi.durationMinutes(button.dataset.time) === QuickJiraUi.durationMinutes(current));
      });
    };
    bulkTimeInput?.addEventListener('input', event => {
      if (draft) { draft.timeSpent = event.target.value; draft.autoAllocated = false; }
      markBulkUserEdited();
      syncBulkPresetState();
      updateBulkTotal();
    });
    row.querySelectorAll('.bulk-preset-btn').forEach(button => {
      button.addEventListener('click', () => {
        const value = button.dataset.time || '';
        if (!value || !bulkTimeInput) return;
        bulkTimeInput.value = value;
        if (draft) { draft.timeSpent = value; draft.autoAllocated = false; }
        markBulkUserEdited();
        syncBulkPresetState();
        updateBulkTotal();
        bulkTimeInput._syncDurationStepper?.();
      });
    });
    row.querySelector('.bulk-description')?.addEventListener('input', event => {
      if (draft) draft.description = event.target.value;
    });
    row.querySelector('.bulk-overtime')?.addEventListener('change', event => {
      if (draft) { draft.overtime = event.target.checked; draft.autoAllocated = false; }
      row.querySelector('.bulk-ot-start-field')?.classList.toggle('hidden', !event.target.checked);
      markBulkUserEdited();
      updateBulkTotal();
    });
    row.querySelector('.bulk-ot-start')?.addEventListener('change', event => { if (draft) draft.overtimeStart = event.target.value; markBulkUserEdited(); });
    row.querySelector('.bulk-remove-btn')?.addEventListener('click', () => {
      state.bulkSelectedKeys.delete(key);
      state.bulkDrafts.delete(key);
      markBulkUserEdited();
      renderBulkItems();
      showToast(`Đã bỏ ${key} khỏi lần Log tất cả này.`);
    });
  });
  enhanceDurationInputs(wrap);
  updateBulkTotal();
}

function openBulkEditor() { openBulkAll(); }

function renderBulkSuccess(data) {
  const result = $('resultCard');
  result.className = 'result ok';
  result.innerHTML = `
    <h3>✓ Bulk Logwork thành công</h3>
    <div class="meta">${escapeHtml(data.date)} · ${data.items.length} issue · Tổng ${minutesLabel(data.totalMinutes)}</div>
    ${data.items.map(item => `
      <div class="bulk-result-item">
        <div class="bulk-result-head"><strong>${escapeHtml(item.key)}${item.overtime ? ' · OT' : ''}</strong><span>${minutesLabel(item.minutes)}</span></div>
        ${item.segments.map(segment => `<div class="segment"><span>${escapeHtml(segment.start)} → ${escapeHtml(segment.end)}</span><span>${minutesLabel(segment.minutes)}</span></div>`).join('')}
        ${(() => { const t = (data.transitions || []).find(x => x.key === item.key); return t ? `<div class="transition-note ${t.ok ? 'ok' : 'warn'}">${t.ok ? `✓ ${escapeHtml(transitionPathLabel(t))}` : `⚠ ${escapeHtml(t.message || 'Chưa chuyển được trạng thái')}`}</div>` : ''; })()}
      </div>
    `).join('')}
  `;
  showAnimated(result);
  requestAnimationFrame(() => result.scrollIntoView({ behavior: 'smooth', block: 'center' }));
}

async function submitBulkWorklog(event) {
  if (bulkAutoMode() || bulkPeriodMode() === "week" || !bulkDraftList().some(x=>x.overtime)) {event.preventDefault();return window.QuickJiraBatch?.prepare();}
  event.preventDefault();
  if (state.bulkSubmitInFlight) return;
  if (!validateDurationFields($('bulkForm'))) return;
  const items = bulkDraftList().map(item => ({
    key: item.key,
    project: item.project,
    timeSpent: String(item.timeSpent || '').trim(),
    description: String(item.description || item.summary || '').trim(),
    overtime: item.overtime === true,
    overtimeStart: item.overtime ? item.overtimeStart || '' : ''
  }));
  if (!items.length) return showToast('Chưa có issue để Bulk Logwork.');
  if (items.some(item => !item.timeSpent || !item.description)) return showToast('Vui lòng nhập đủ thời lượng và mô tả cho từng issue.');

  const date = $('bulkDate').value;
  const totalMinutes = items.reduce((sum, item) => sum + parseTimeSpentClient(item.timeSpent), 0);
  const overtimeMinutes = items.filter(item => item.overtime).reduce((sum, item) => sum + parseTimeSpentClient(item.timeSpent), 0);
  const confirmed = await confirmLogAction({
    title: 'Xác nhận Log tất cả?',
    message: 'Bạn sắp ghi nhiều worklog lên Jira. Hãy kiểm tra nhanh ngày, số Sub-task và tổng thời gian để tránh bấm nhầm.',
    rows: [
      ['Ngày logwork', date],
      ['Sub-task', `${items.length} mục`],
      ['Tổng thời gian', minutesLabel(totalMinutes)],
      ...(overtimeMinutes > 0 ? [['Trong đó OT', minutesLabel(overtimeMinutes)]] : [])
    ],
    confirmLabel: 'XÁC NHẬN LOG TẤT CẢ'
  });
  if (!confirmed || state.bulkSubmitInFlight) return;

  state.bulkSubmitInFlight = true;
  const requestId = createRequestId('bulk');
  const btn = $('bulkLogBtn');
  btn.disabled = true;
  btn.textContent = 'ĐANG LOG TẤT CẢ...';
  $('resultCard').classList.add('hidden');
  startLogProgress('bulk', items.length);
  try {
    const data = await api('/api?action=bulk-worklog', {
      method: 'POST',
      body: JSON.stringify({ date, items, requestId }),
      requestId,
      onProgress: updateLogProgress
    });
    if (items.some(item => item.overtime && !(data.items || []).some(saved => saved.key === item.key && saved.overtime === true && saved.overtimeVerified === true))) throw new Error('Chưa xác nhận Overtime cho tất cả task. Hãy tải lại lịch/Jira trước khi log lại.');
    finishWorklogResult(data);
    for (const item of data.items || []) {
      addRecentIssue({ key: item.key, project: item.project, summary: item.summary });
    }
    if (items.length) {
      const last = items[items.length - 1];
      const lastDraft = state.bulkDrafts.get(last.key);
      state.prefs.lastProject = last.project;
      if (lastDraft?.autoAllocated !== true) state.prefs.lastTimeSpent = last.timeSpent;
      savePrefs();
      setLastLog({ ...last, date }, (data.items || []).find(x => x.key === last.key)?.summary || last.description);
    }
    renderBulkSuccess(data);
    addAuditEntry({ ok: true, type: 'Bulk', key: `${data.items.length} issue`, message: `${data.date} · ${minutesLabel(data.totalMinutes)}`, segments: (data.items || []).flatMap(x => x.segments || []) });
    const firstRange = data.items?.[0]?.segments?.map(segment => `${segment.start}–${segment.end}`).join(' · ') || '';
    showToast(data.items.length === 1 ? `Đã log ${data.items[0].key}${firstRange ? ` · ${firstRange}` : ''}` : `Đã log ${data.items.length} Sub-task lên Jira.`);
    showLateLogWarning(date);
    invalidateHistoryCache();
    invalidateDayAuditCache(date);
    void refreshDashboard({ force: true });
    const loggedKeys = new Set((data.items || []).map(item => String(item.key || '').toUpperCase()));
    state.filterIssues = state.filterIssues.filter(item => !loggedKeys.has(String(item.key || '').toUpperCase()));
    state.filterLoaded = true;
    resetBulkState();
    renderFilterIssues();
    void loadFilterIssues({ quiet: true });
  } catch (error) {
    const result = $('resultCard');
    result.className = 'result error';
    finishLogProgress(false, error);
    result.innerHTML = `<h3>${error.code === 'RESULT_UNKNOWN' ? 'Chưa xác định kết quả Bulk' : 'Bulk Logwork chưa thành công'}</h3><div class="meta">${escapeHtml(error.message)}</div>`;
    showAnimated(result);
    addAuditEntry({ ok: false, type: 'Bulk', message: error.message });
    showToast(error.message);
  } finally {
    state.bulkSubmitInFlight = false;
    btn.textContent = 'LOG TẤT CẢ';
    updateBulkTotal();
  }
}

$('loginForm').addEventListener('submit', event => {
  event.preventDefault();
  performLogin({ captchaRetry: false });
});

$('cancelLogConfirmBtn')?.addEventListener('click', () => closeLogConfirmation(false));
$('confirmLogBtn')?.addEventListener('click', () => {
  if (!state.confirmOpen || state.confirmAccepting) return;
  state.confirmAccepting = true;
  const button = $('confirmLogBtn');
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.textContent = 'Đang logwork…';
  $('cancelLogConfirmBtn').disabled = true;
  // Paint immediate acceptance before the async caller starts preparation.
  setTimeout(() => {
    state.confirmAccepting = false;
    closeLogConfirmation(true);
  }, 120);
});
document.querySelectorAll('[data-close-log-confirm]').forEach(el => el.addEventListener('click', () => closeLogConfirmation(false)));

$('captchaRetryBtn')?.addEventListener('click', () => performLogin({ captchaRetry: true }));
$('jiraVerifyBtn')?.addEventListener('click', () => {
  showToast('Hoàn tất xác minh trên Jira rồi quay lại và bấm “Tôi đã xác minh – Thử lại”.');
});
for (const id of ['username', 'password']) {
  $(id)?.addEventListener('input', () => {
    loginInputRevision += 1;
    if (state.captchaRequired) setCaptchaPanel(false);
    setLoginError('');
  });
}

$('rememberLogin').addEventListener('change', () => {
  loginInputRevision += 1;
  rememberedLoginLoadSeq += 1;
  if (!$('rememberLogin').checked) {
    void QuickJiraCredentials.clear().then(() => {
      if (!$('rememberLogin').checked) $('rememberLoginHint').textContent = 'Đã xóa bản lưu của app trên thiết bị này.';
    }).catch(() => {
      $('rememberLoginHint').textContent = 'Chưa xóa được bản lưu trên thiết bị. Hãy thử lại.';
    });
  } else $('rememberLoginHint').textContent = 'Sẽ lưu trên thiết bị này sau khi đăng nhập thành công.';
});
if (!QuickJiraCredentials.supported()) {
  $('rememberLogin').disabled = true;
  $('rememberLoginHint').textContent = 'Không thể lưu đăng nhập trên trình duyệt này. Bạn vẫn có thể đăng nhập bình thường.';
}

$('logoutBtn').addEventListener('click', async () => {
  if (state.calendarMovePending) return;
  if (!confirm(state.calendarDrafts.size ? 'Đang có lịch chưa lưu. Đăng xuất sẽ bỏ các thay đổi này. Tiếp tục?' : 'Đăng xuất khỏi Jira?')) return;
  $('logoutBtn').disabled = true;
  await window.QuickJiraPush?.beforeLogout();
  try { await api('/api?action=logout', { method: 'POST', body: '{}' }); } catch {}
  finally { $('logoutBtn').disabled = false; }
  setLoggedOut();
});

$('refreshFilterBtn').addEventListener('click', () => loadFilterIssues());
$('filterIssueSearch').addEventListener('input', renderFilterIssues);
$('logAllBtn').addEventListener('click', openBulkAll);
$('cancelBulkBtn').addEventListener('click', () => resetBulkState({ animate: true }));
$('bulkForm').addEventListener('submit', submitBulkWorklog);
$('bulkRedistributeBtn')?.addEventListener('click', () => {
  void requestBulkSmartAllocation();
});
$('closeWorklogBtn').addEventListener('click', () => closeSingleEditorAnimated());
$('mobileEditorBackdrop')?.addEventListener('click', () => {
  if (!$('bulkCard').classList.contains('hidden')) return resetBulkState({ animate: true });
  if (!$('worklogCard').classList.contains('hidden')) closeSingleEditorAnimated({ hideResult: false });
});

$('date').addEventListener('change', () => {
  state.holidayShiftedFrom = '';
  if (!$('date').value) $('date').value = getSessionLogDate();
  setSessionLogDate($('date').value);
  updateSingleOvertimeHint();
  updateSingleCapacity();
  void loadSingleCapacity();
});
document.querySelectorAll('input[name="bulkPeriod"]').forEach(el=>el.addEventListener('change',()=>{syncBulkWeekOptions();updateBulkTotal();}));
$('bulkAutoAllocate').addEventListener('change',updateBulkTotal);
$('bulkWeek').addEventListener('click',()=>{try{$('bulkWeek').showPicker?.();}catch{}});
$('bulkAllocationHelpBtn').addEventListener('click',openBulkHelp);
$('bulkAllocationHelpDone').addEventListener('click',finishBulkHelp);
$('bulkAllocationHelpClose').addEventListener('click',event=>{void finishBulkHelp(event,false);});
$('bulkAllocationHelpDialog').addEventListener('cancel',()=>{resetBulkHelpMotion();bulkHelpOwner='';});
$('bulkAllocationHelpDialog').addEventListener('close',()=>{resetBulkHelpMotion();bulkHelpOwner='';});
$('bulkAllocationHelpBtn').addEventListener('animationend',()=>{$('bulkAllocationHelpBtn').classList.remove('is-help-returned');});
$('bulkWeek').addEventListener('change',()=>{if(!$('bulkWeek').value)$('bulkWeek').value=$('bulkDate').value||getSessionLogDate();syncBulkWeekOptions();updateBulkTotal();});
$('bulkDate').addEventListener('change', () => {
  if (!$('bulkDate').value) $('bulkDate').value = getSessionLogDate();
  setSessionLogDate($('bulkDate').value);
  $('bulkWeek').value=$('bulkDate').value;syncBulkWeekOptions();
  state.bulkAllocation = {
    autoApplied: false,
    userEdited: false,
    remainingMinutes: 0,
    message: 'Mặc định 1h cho mỗi Sub-task. Bấm “TỰ ĐỘNG PHÂN BỔ” nếu muốn app chia phần giờ còn thiếu đến 8h.'
  };
  // Keep entered TimeSpent when changing dates or switching back from preview.
  renderBulkItems();
  setTimeout(() => { void loadBulkCapacity(); }, 0);
});

$('overtime')?.addEventListener('change', () => {
  updateSingleOvertimeHint();
  updateSingleCapacity();
});

function syncSinglePresetState() {
  const current = QuickJiraUi.durationMinutes($('timeSpent')?.value);
  document.querySelectorAll('.preset-btn').forEach(button => {
    button.classList.toggle('active', QuickJiraUi.durationMinutes(button.dataset.time) === current);
  });
  $('timeSpent')?._syncDurationStepper?.();
}

$('timeSpent').addEventListener('input', () => {
  syncSinglePresetState();
  updateSingleCapacity();
});
$('timeSpent').addEventListener('change', () => {
  const value = $('timeSpent').value.trim();
  if (value) {
    state.prefs.lastTimeSpent = value;
    savePrefs();
  }
  syncSinglePresetState();
  updateSingleCapacity();
});

document.querySelectorAll('.correction-preset-btn').forEach(button => {
  button.addEventListener('click', () => {
    $('correctionTimeSpent').value = button.dataset.time;
    $('correctionTimeSpent').dispatchEvent(new Event('input', { bubbles: true }));
    // A preset is a button action; it must not open the mobile keyboard.
    button.focus({ preventScroll: true });
  });
});
$('correctionTimeSpent').addEventListener('input', syncCorrectionFields);
$('correctionTimeSpent').addEventListener('change', syncCorrectionFields);
$('correctionDate').addEventListener('change', syncCorrectionFields);
$('correctionOvertime').addEventListener('change', () => { correctionOvertimeTouched = true; syncCorrectionFields(); });
$('keepCorrectionOvertimeBtn').addEventListener('click', () => {
  correctionOvertimeTouched = false;
  $('correctionOvertime').checked = correctionInitialOvertime === true;
  $('correctionOvertime').indeterminate = correctionInitialOvertime === null;
  $('correctionFeedback').classList.add('hidden');
  $('correctionErrorDetails').classList.add('hidden');
  syncCorrectionFields();
});

document.querySelectorAll('.preset-btn').forEach(button => {
  button.addEventListener('click', () => {
    const value = button.dataset.time || '';
    $('timeSpent').value = value;
    showFieldError($('timeSpent'));
    state.prefs.lastTimeSpent = value;
    savePrefs();
    syncSinglePresetState();
    updateSingleCapacity();
  });
});

$('themeBtn')?.addEventListener('click', toggleTheme);
$('plannerBtn')?.addEventListener('click', openPlanner);
$('historyBtn')?.addEventListener('click', openHistory);
$('mobilePlannerBtn')?.addEventListener('click', openPlanner);
$('mobileHistoryBtn')?.addEventListener('click', openHistory);
$('lightThemeBtn')?.addEventListener('click', () => applyTheme('light'));
$('darkThemeBtn')?.addEventListener('click', () => applyTheme('dark'));
$('settingsBtn').addEventListener('click', openSettings);
document.addEventListener('qjl:open-push-settings', () => {
  openSettings();
  requestAnimationFrame(() => {
    resetSettingsScroll();
    $('pushToggle')?.focus({preventScroll:true});
    resetSettingsScroll();
  });
});
$('closeSettingsBtn').addEventListener('click', closeSettings);
document.querySelectorAll('[data-close-settings]').forEach(el => el.addEventListener('click', closeSettings));
$('closePlannerBtn')?.addEventListener('click', closePlanner);
$('closeHistoryBtn')?.addEventListener('click', closeHistory);
// Summary closes only by its X; backdrop clicks do not dismiss it.
document.querySelectorAll('[data-close-history]').forEach(el => el.addEventListener('click', closeHistory));
$('installPwaBtn')?.addEventListener('click', installPwa);
['settingsOverlay', 'plannerOverlay', 'historyOverlay'].forEach(id => {
  $(id)?.querySelector('.settings-backdrop')?.addEventListener('touchmove',event=>{if(event.cancelable)event.preventDefault();},{passive:false});
});

$('refreshWorklogHistoryBtn').addEventListener('click', () => loadWorklogHistory({ force: true }));
$('historyListViewBtn').addEventListener('click', () => setHistoryView('list'));
$('historyCalendarViewBtn').addEventListener('click', () => setHistoryView('calendar'));
$('calendarWeekBtn').addEventListener('click', () => setCalendarMode('week'));
$('calendarMonthBtn').addEventListener('click', () => setCalendarMode('month'));
$('refreshDashboardBtn').addEventListener('click', () => refreshDashboard({ force: true }));
setInterval(() => { if (state.user && !document.hidden && vietnamToday() !== state.dashboardDate) void refreshDashboard({ force: true }); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.user && (vietnamToday() !== state.dashboardDate || Date.now() - state.dashboardUpdated > 60000)) void refreshDashboard({ force: true }); });
$('closeLogProgressBtn').addEventListener('click', closeLogProgress);
$('logProgressDialog').addEventListener('cancel', event => { event.preventDefault(); if (!state.logProgress?.active) closeLogProgress(); });
window.addEventListener('focus', () => { if (state.user && (vietnamToday() !== state.dashboardDate || Date.now() - state.dashboardUpdated > 60000)) void refreshDashboard({ force: true }); });
$('calendarPrevBtn').addEventListener('click', () => moveHistoryMonth(-1));
$('calendarNextBtn').addEventListener('click', () => moveHistoryMonth(1));
$('calendarTodayBtn').addEventListener('click', () => moveHistoryMonth(0));
$('calendarDate').addEventListener('change', () => {
  if (!QuickJiraUi.validDate($('calendarDate').value)) {
    syncCalendarControls();
    return showToast('Vui lòng chọn ngày hợp lệ.');
  }
  $('historyDate').value = $('calendarDate').value;
  void loadWorklogHistory({ quiet: true });
});
$('calendarProjectColorsBtn').addEventListener('click', () => {
  const results = $('historyResults'), top = results.scrollTop, left = results.scrollLeft;
  state.projectColors = !state.projectColors;
  writeStorage(STORAGE.projectColors, state.projectColors);
  if (state.projectColors) resetProjectPalette();
  renderWorklogHistory();
  results.scrollTo(left, top);
  scheduleWeekFit();
});
if (window.ResizeObserver) new ResizeObserver(scheduleWeekFit).observe($('historyResults'));
window.addEventListener('resize', syncCalendarViewport);
window.visualViewport?.addEventListener('resize', syncCalendarViewport);
$('calendarFullscreenBtn').addEventListener('click', () => { void (state.calendarFullscreen ? exitCalendarFullscreen() : enterCalendarFullscreen()); });
$('calendarOptionsBtn').addEventListener('click', () => {
  const open = $('historyOverlay').classList.toggle('calendar-options-open');
  $('calendarOptionsBtn').setAttribute('aria-expanded', String(open));
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && state.calendarNativeFullscreen) void exitCalendarFullscreen({ nativeEnded: true });
});
window.visualViewport?.addEventListener('resize', syncCorrectionViewport);
window.visualViewport?.addEventListener('scroll', syncCorrectionViewport);
window.addEventListener('resize', syncCorrectionViewport);
$('calendarRefreshBtn').addEventListener('click', () => { resetProjectPalette(); void loadWorklogHistory({ quiet: true, force: true }); });
$('historyDate').addEventListener('change', () => loadWorklogHistory({ quiet: true }));
$('togglePasswordBtn').addEventListener('click', () => setPasswordVisible($('password').type === 'password'));
$('loginForm').addEventListener('submit', () => setPasswordVisible(false));

$('historyKey')?.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  void loadWorklogHistory();
});
$('cancelCorrectionBtn').addEventListener('click', closeCorrection);
$('worklogCorrectionDialog').addEventListener('cancel', event => {
  event.preventDefault();
  void closeCorrection();
});
$('worklogCorrectionDialog').addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const elements = [...$('worklogCorrectionDialog').querySelectorAll('button, input, textarea, select, [tabindex]')]
    .filter(element => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length);
  const first = elements[0], last = elements.at(-1);
  if (!first) return;
  if (event.shiftKey && document.activeElement === first || !event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
let correctionBackdropPressed = false;
$('worklogCorrectionDialog').addEventListener('pointerdown', event => {
  correctionBackdropPressed = event.target === $('worklogCorrectionDialog');
});
$('worklogCorrectionDialog').addEventListener('click', event => {
  if (correctionBackdropPressed && event.target === $('worklogCorrectionDialog')) void closeCorrection();
  correctionBackdropPressed = false;
});
correctionDesktopQuery.addEventListener('change', () => {
  const panel = $('worklogCorrectionPanel');
  if (panel.classList.contains('hidden') || panel.classList.contains('qjl-closing')) return;
  syncCorrectionPresentation();
  syncCorrectionViewport();
});
$('saveCorrectionBtn').addEventListener('click', saveCorrection);
$('deleteCorrectionBtn').addEventListener('click', deleteCurrentCorrection);
$('clearAuditHistoryBtn').addEventListener('click', () => {
  if (!state.auditHistory.length) return;
  if (!confirm('Xóa toàn bộ lịch sử thao tác trên thiết bị này?')) return;
  state.auditHistory = [];
  writeStorage(STORAGE.audit, state.auditHistory);
  renderAuditHistory();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || $('companyCalendarDialog')?.open || window.QuickJiraSeasonalThemes?.previewing || $('seasonalDialog')?.open) return;
  if ($('logProgressDialog').open) { event.preventDefault(); if (!state.logProgress?.active) closeLogProgress(); return; }
  if ($('worklogCorrectionDialog').open) {
    event.preventDefault();
    event.stopImmediatePropagation();
    void closeCorrection();
    return;
  }
  if (!$('logConfirmOverlay')?.classList.contains('hidden')) {
    event.preventDefault();
    event.stopImmediatePropagation();
    closeLogConfirmation(false);
    return;
  }
  if ($('summaryDetail').open || !$('plannerOverlay')?.classList.contains('hidden')) { event.preventDefault(); return; }
  if (!$('historyOverlay')?.classList.contains('hidden')) {
    if (state.calendarFullscreen) { event.preventDefault(); void exitCalendarFullscreen(); return; }
    return closeHistory();
  }
  if (!$('settingsOverlay')?.classList.contains('hidden')) closeSettings();
});

$('logBtn')?.addEventListener('click', () => { state.logAndNextRequested = false; });
$('logNextBtn')?.addEventListener('click', () => { state.logAndNextRequested = true; });


document.addEventListener('keydown', event => {
  if ($('worklogCorrectionDialog').open) return;
  const active = document.activeElement;
  const typing = active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName);
  if (event.key === 'Escape' && document.body.classList.contains('desktop-editor-open')) {
    event.preventDefault();
    if (!$('bulkCard')?.classList.contains('hidden')) resetBulkState({ animate: true });
    else if (!$('worklogCard')?.classList.contains('hidden')) closeSingleEditorAnimated({ hideResult: false });
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && state.user) {
    event.preventDefault();
    $('filterIssueSearch')?.focus();
    $('filterIssueSearch')?.select?.();
    return;
  }
  if (event.key === '/' && !typing && state.user) {
    event.preventDefault();
    $('filterIssueSearch')?.focus();
    return;
  }
  if (event.key === 'Enter' && active === $('filterIssueSearch') && !event.ctrlKey && !event.metaKey) {
    const first = filteredIssues()[0];
    if (first) { event.preventDefault(); selectIssue(first); }
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && state.user) {
    if (!$('worklogCard')?.classList.contains('hidden')) {
      event.preventDefault();
      state.logAndNextRequested = false;
      $('worklogForm')?.requestSubmit($('logBtn'));
    } else if (!$('bulkCard')?.classList.contains('hidden')) {
      event.preventDefault();
      $('bulkForm')?.requestSubmit($('bulkLogBtn'));
    }
  }
});

const worklogRequiredMessages = {
  date: 'Chọn ngày logwork hợp lệ.',
  description: 'Nhập mô tả công việc đã thực hiện.',
  timeSpent: 'Nhập thời lượng, ví dụ 30m hoặc 1h 30m.'
};

for (const [id, message] of Object.entries(worklogRequiredMessages)) {
  const input = $(id);
  input.addEventListener('invalid', () => showFieldError(input, message));
  if (id !== 'timeSpent') {
    input.addEventListener('input', () => {
      if (input.validity.valid && input.value.trim()) showFieldError(input);
    });
  }
}

$('worklogForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (state.submitInFlight || state.bulkSubmitInFlight) return;
  if (!validateDurationFields($('worklogForm'))) return;
  const description = $('description');
  if (!description.value.trim()) {
    showFieldError(description, worklogRequiredMessages.description);
    description.focus();
    return;
  }
  if (singleCapacityExceeded()) {
    updateSingleCapacity();
    return showToast('Tổng giờ thường dự kiến vượt 8h. Hãy giảm thời lượng hoặc chọn Overtime để log ngoài giờ.');
  }
  const calendarSubmission = !!state.calendarLogContext;
  if (calendarSubmission && !/^([01]\d|2[0-3]):[0-5]\d$/.test($('calendarStart').value)) return showCalendarLogError('Vui lòng chọn giờ bắt đầu hợp lệ.');
  const logAndNext = !calendarSubmission && state.logAndNextRequested === true;
  state.logAndNextRequested = false;
  const payload = {
    key: $('key').value.trim(),
    project: $('project').value.trim(),
    timeSpent: $('timeSpent').value.trim(),
    date: $('date').value,
    description: description.value.trim(),
    overtime: $('overtime').checked,
    overtimeStart: $('overtime').checked ? $('overtimeStart').value : '',
    ...(calendarSubmission ? { startTime: $('calendarStart').value } : {})
  };
  // Keep a new multi-piece entry as one draggable draft until final confirmation.
  if(calendarSubmission&&!payload.overtime){
    const start=QuickJiraBatchPlan.minute(payload.startTime),duration=parseTimeSpentClient(payload.timeSpent);
    if(start>=480&&start<720&&start+duration>720){
      await window.QuickJiraBatch.prepareSingle(payload);return;
    }
  }
  const confirmed = await confirmLogAction({
    title: logAndNext ? 'Xác nhận Log & Next?' : 'Xác nhận Logwork?',
    message: 'Worklog sẽ được ghi lên Jira và có thể cập nhật trạng thái issue. Hãy kiểm tra nhanh trước khi xác nhận.',
    rows: [
      ['Sub-task', payload.key || '—'],
      ['Ngày logwork', payload.date || '—'],
      ...(calendarSubmission ? [['Giờ bắt đầu', payload.startTime || '—']] : []),
      ['Thời lượng', payload.timeSpent || '—'],
      ['Loại', payload.overtime ? 'Overtime (OT)' : 'Giờ thường']
    ],
    confirmLabel: logAndNext ? 'XÁC NHẬN LOG & NEXT' : 'XÁC NHẬN LOG'
  });
  if (!confirmed || state.submitInFlight) return;

  state.submitInFlight = true;
  const currentKeyBeforeLog = payload.key.toUpperCase();
  const currentIndexBeforeLog = state.filterIssues.findIndex(item => String(item.key || '').toUpperCase() === currentKeyBeforeLog);
  const requestId = createRequestId('worklog');
  const btn = $('logBtn');
  const nextBtn = $('logNextBtn');
  btn.disabled = true;
  if (nextBtn) nextBtn.disabled = true;
  const activeButton = logAndNext && nextBtn ? nextBtn : btn;
  activeButton.setAttribute('aria-busy', 'true');
  btn.textContent = 'ĐANG LOG WORK...';
  if (nextBtn && logAndNext) nextBtn.textContent = 'ĐANG LOG...';
  $('resultCard').classList.add('hidden');
  startLogProgress('single');
  try {
    const data = await api('/api?action=worklog', { method: 'POST', body: JSON.stringify({ ...payload, requestId }), requestId, onProgress: updateLogProgress });
    if (calendarSubmission && (data.exactStart !== true || !data.segments?.length || data.segments[0].start !== payload.startTime || data.segments.reduce((n,s)=>n+s.minutes,0)!==parseTimeSpentClient(payload.timeSpent))) throw new Error('Chưa xác nhận worklog đúng giờ đã chọn. Hãy tải lại lịch/Jira trước khi log lại.');
    if (payload.overtime && (data.overtime !== true || data.overtimeVerified !== true)) throw new Error('Chưa xác nhận Overtime trên Jira. Hãy tải lại lịch/Jira trước khi log lại.');
    finishWorklogResult(data);

    state.prefs.lastProject = payload.project;
    state.prefs.lastTimeSpent = payload.timeSpent;
    savePrefs();
    addRecentIssue({ key: data.issue.key, project: payload.project, summary: data.issue.summary || state.currentIssueSummary });
    setLastLog(payload, data.issue.summary || state.currentIssueSummary);

    const result = $('resultCard');
    result.className = 'result ok';
    result.innerHTML = `
      <h3>✓ Logwork thành công</h3>
      <div class="meta"><strong>${escapeHtml(data.issue.key)}</strong>${data.issue.summary ? ` · ${escapeHtml(data.issue.summary)}` : ''}${data.overtime ? ' · <b>OT</b>' : ''}<br>${escapeHtml(data.date)} · Tổng ${minutesLabel(data.totalMinutes)}${data.workWindow ? ` · ${escapeHtml(data.workWindow)}` : ''}</div>
      ${data.segments.map(s => `<div class="segment"><span>${escapeHtml(s.start)} → ${escapeHtml(s.end)}</span><span>${minutesLabel(s.minutes)}</span></div>`).join('')}
      <div class="transition-note ${data.transition?.ok ? 'ok' : 'warn'}">${data.transition?.ok ? `✓ Trạng thái: ${escapeHtml(transitionPathLabel(data.transition))}` : `⚠ ${escapeHtml(data.transition?.message || 'Worklog đã tạo nhưng chưa chuyển được trạng thái.')}`}</div>
    `;
    showAnimated(result);
    result.dataset.lastSuccess = data.issue.key;
    addAuditEntry({ ok: true, key: data.issue.key, message: `${data.date} · ${minutesLabel(data.totalMinutes)}`, segments: data.segments });
    const loggedRange = (data.segments || []).map(segment => `${segment.start}–${segment.end}`).join(' · ');
    showToast(`Đã log ${data.issue.key}${loggedRange ? ` · ${loggedRange}` : ''}`);
    showLateLogWarning(payload.date);
    invalidateHistoryCache();
    invalidateDayAuditCache(payload.date);
    void refreshDashboard({ force: true });
    state.singleCapacitySeq += 1;
    $('worklogCard').classList.add('hidden');
    document.body.classList.remove('single-log-open');
    closeMobileEditor();
    closeDesktopEditor();
    $('key').value = '';
    $('project').value = '';
    $('description').value = '';
    if ($('overtime')) $('overtime').checked = false;
    if ($('overtimeStart')) $('overtimeStart').value = '';
    updateSingleOvertimeHint();
    state.currentIssueSummary = '';
    markSelectedIssue('');

    state.filterIssues = state.filterIssues.filter(item => String(item.key || '').toUpperCase() !== currentKeyBeforeLog);
    state.filterLoaded = true;
    renderFilterIssues();

    if (calendarSubmission) {
      closeLogProgress();
      closeCalendarLog({ force: true });
      await loadWorklogHistory({ quiet: true, force: true });
      void loadFilterIssues({ quiet: true });
    } else if (logAndNext) {
      const nextIndex = currentIndexBeforeLog >= 0 ? Math.min(currentIndexBeforeLog, Math.max(0, state.filterIssues.length - 1)) : 0;
      const nextIssue = state.filterIssues[nextIndex] || state.filterIssues[0];
      if (nextIssue) {
        selectIssue(nextIssue, { scroll: false, focusTime: true });
        showToast(`Đã log ${data.issue.key}. Tiếp theo: ${nextIssue.key}`);
      } else {
        showToast(`Đã log ${data.issue.key}. Không còn Sub-task chưa logwork.`);
        requestAnimationFrame(() => result.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      }
      void loadFilterIssues({ quiet: true });
    } else {
      requestAnimationFrame(() => result.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      void loadFilterIssues({ quiet: true });
    }
  } catch (error) {
    const result = $('resultCard');
    result.className = 'result error';
    finishLogProgress(false, error);
    if (calendarSubmission) showCalendarLogError(error.message);
    result.innerHTML = `<h3>${error.code === 'RESULT_UNKNOWN' ? 'Chưa xác định kết quả log' : 'Logwork chưa thành công'}</h3><div class="meta">${escapeHtml(error.message)}</div>`;
    showAnimated(result);
    addAuditEntry({ ok: false, key: $('key').value.trim().toUpperCase(), message: error.message });
    showToast(error.message);
  } finally {
    state.submitInFlight = false;
    activeButton.removeAttribute('aria-busy');
    btn.disabled = false;
    btn.textContent = 'LOG WORK';
    if (nextBtn) { nextBtn.disabled = false; nextBtn.textContent = 'LOG & NEXT'; }
    updateSingleCapacity();
  }
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
}

applyTheme(readThemePreference(), { persist: false });
setupBottomSheetDrag('worklogCard');
setupBottomSheetDrag('bulkCard');
setupCorrectionSheetDrag();
loadQuickData();
$('date').value = getSessionLogDate();
window.addEventListener('resize', () => {
  if (!isMobileEditorMode() && document.body.classList.contains('mobile-editor-open')) closeMobileEditor();
});

$('bulkDate').value = getSessionLogDate();
updateSingleOvertimeHint();
$('historyDate').value = todayLocal();
enhanceDurationInputs();
hydrateQuickInputs();
renderBulkSelection();
['gesturestart', 'gesturechange', 'gestureend'].forEach(name => {
  document.addEventListener(name, event => event.preventDefault(), { passive: false });
});
window.addEventListener('online', updateConnectionState);
window.addEventListener('offline', updateConnectionState);
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  state.deferredInstallPrompt = event;
  updatePwaUi();
});
window.addEventListener('appinstalled', () => {
  state.deferredInstallPrompt = null;
  updatePwaUi();
  showToast('Đã cài Quick Jira Log lên thiết bị.');
});
let deferredAppUpdateWorker = null;
function paintAppUpdate(percent,phase) {
  $('appUpdateProgress').hidden=false;
  $('appUpdatePercent').textContent=percent+'%';
  $('appUpdateBar').style.width=percent+'%';
  $('appUpdateMeter').setAttribute('aria-valuenow',String(percent));
  $('appUpdateStatus').textContent=phase;
}
function appUpdateWorker(registration) { return registration?.waiting || registration?.active || registration; }
function showAppUpdateBanner(registration) {
  state.swUpdateRegistration = registration || state.swUpdateRegistration;
  const target = appUpdateWorker(state.swUpdateRegistration);
  if (target && target === deferredAppUpdateWorker) return;
  const dialog = $('appUpdateBanner');
  if (!dialog || dialog.open) return;
  dialog.classList.remove('hidden');
  $('appUpdateStatus').textContent = '';
  $('appUpdateProgress').hidden=true;
  dialog.showModal();
}
function dismissAppUpdate() {
  if (state.swUpdateRequested) return;
  deferredAppUpdateWorker = appUpdateWorker(state.swUpdateRegistration);
  const dialog = $('appUpdateBanner');
  if (dialog?.open) dialog.close();
  dialog?.classList.add('hidden');
}

function appUpdateWriting() {
  return state.submitInFlight || state.bulkSubmitInFlight || state.calendarMovePending || window.QuickJiraBatch?.running;
}
$('appUpdateBtn')?.addEventListener('click', async () => {
  if(appUpdateWriting()) { $('appUpdateStatus').textContent='Đợi lượt xử lý hiện tại hoàn tất rồi cập nhật.'; return; }
  if((state.calendarDrafts.size || !$('bulkCard').classList.contains('hidden') || !$('worklogCard').classList.contains('hidden')) && !confirm('Cập nhật sẽ tải lại giao diện. Bản nháp logwork chưa ghi sẽ không được giữ. Cập nhật ngay?')) return;
  const button=$('appUpdateBtn');button.disabled=true;button.textContent='Đang cập nhật…';
  $('dismissAppUpdateBtn').disabled=true;
  paintAppUpdate(10,'Đang chuẩn bị cập nhật ứng dụng…');
  try {
    await Promise.allSettled([window.QuickJiraProjectReport?.flush(),window.QuickJiraResume?.flush()]);
    paintAppUpdate(45,'Đã lưu trạng thái; đang kích hoạt phiên bản mới…');
    state.swUpdateRequested=true;
    const waiting=state.swUpdateRegistration?.waiting;
    if(!waiting) {paintAppUpdate(100,'Đang tải lại ứng dụng…');return location.reload();}
    waiting.postMessage({ type: 'SKIP_WAITING' });
    paintAppUpdate(75,'Đã gửi yêu cầu kích hoạt; đang chờ phiên bản mới…');
    // Keep the old app usable if installation/activation fails; never force reload
    // while the old controller is still serving the page.
    setTimeout(()=>{if(!state.swReloading){state.swUpdateRequested=false;button.disabled=false;button.textContent='Thử cập nhật lại';$('dismissAppUpdateBtn').disabled=false;$('appUpdateStatus').textContent='Chưa kích hoạt được bản mới. Kiểm tra kết nối và thử lại.';}},12000);
  } catch {state.swUpdateRequested=false;button.disabled=false;button.textContent='Thử cập nhật lại';$('dismissAppUpdateBtn').disabled=false;$('appUpdateStatus').textContent='Chưa cập nhật được. Vui lòng thử lại.';}
});
$('dismissAppUpdateBtn')?.addEventListener('click', dismissAppUpdate);
$('appUpdateBanner')?.addEventListener('cancel', event => { event.preventDefault(); dismissAppUpdate(); });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', async () => {
    try {
      const hadController=!!navigator.serviceWorker.controller;
      const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      state.swUpdateRegistration=registration;
      const observeInstalling=()=>{
        const installing=registration.installing;if(!installing)return;
        const installed=()=>{if(installing.state==='installed' && navigator.serviceWorker.controller)showAppUpdateBanner(registration);};
        installing.addEventListener('statechange',installed);installed();
      };
      registration.addEventListener('updatefound',observeInstalling);observeInstalling();
      if (registration.waiting) showAppUpdateBanner(registration);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if(!state.swUpdateRequested){if(hadController)showAppUpdateBanner(registration);return;}
        if (state.swReloading) return;
        state.swReloading = true;
        try{sessionStorage.setItem('qjl-update-confirmed','1');}catch{}
        paintAppUpdate(100,'Đã kích hoạt phiên bản mới; đang tải lại…');
        location.reload();
      });
      let checking=false,lastChecked=0;
      const check=async()=>{
        if(document.visibilityState==='hidden'||!navigator.onLine||checking)return;
        if(registration.waiting){showAppUpdateBanner(registration);return;}
        if(Date.now()-lastChecked<15000)return;
        checking=true;lastChecked=Date.now();
        try{await registration.update();if(registration.waiting)showAppUpdateBanner(registration);}catch{}finally{checking=false;}
      };
      // Check while app remains open, and immediately after returning to foreground.
      setInterval(check,60000);
      document.addEventListener('visibilitychange',check);
      window.addEventListener('focus',check);window.addEventListener('pageshow',check);window.addEventListener('online',check);
      void check();
    } catch {}
  });
}
updateConnectionState();
updatePwaUi();
checkStatus();

// Refresh calculated targets when the shared calendar changes; preserve Jira data and edits.
document.addEventListener('qjl:company-calendar-changed',()=>{if(!state.user)return;queueMicrotask(()=>{void refreshDashboard();if(state.summary?.loaded)renderSummary();if(state.historyLoaded&&state.historyView==='calendar'&&!state.calendarMovePending){const viewport=captureCalendarViewport();renderWorklogCalendar();restoreCalendarViewport(viewport);}});});
document.addEventListener('qjl:calendar-saved',()=>showToast('Đã lưu lịch làm việc chung của công ty.'));
