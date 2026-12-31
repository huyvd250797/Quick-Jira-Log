importScripts('/push-worker.js');
const CACHE = 'quick-jira-log-v1.50.24-shell';
const DESKTOP_SHELL = ['/lib/calendar-save-policy.js','/operation-control.js','/worklog-analytics.css','/worklog-analytics.js','/lib/worklog-analytics.js','/lib/working-tree-state.js', '/bulk-desktop-grid.js', '/desktop-workspace.css','/desktop-lookup.css', '/jira-issue-icons.js', '/jira-issue-icons.css', '/jira-working-tree.css', '/jira-working-tree.js', '/project-stats.css', '/project-stats.js', '/lib/project-stats.js', '/calendar-desktop.css', '/jira-search.css', '/jira-search.js', '/jira-detail.css', '/lib/jira-content.js', '/jira-actions.js', '/jira-create.js', '/subtask-quick.js', '/subtask-filters.js', '/subtask-scroll-lock.js', '/lib/subtask-recents.js', '/jira-workspace.css', '/jira-attachments.js', '/jira-detail-reading.js', '/lib/jira-editor-codec.js', '/jira-editor.js', '/jira-editor.css', '/jira-subtask-edit.js', '/jira-subtask-edit.css', '/jira-editor-images.js', '/jira-image-viewer.js'];
const SEASONAL_COLLECTION = ['lantern','womensday','hungking','doanngo','family','vulan','national','vietwomen','culture'].map(theme => `/seasonal-collection/${theme}.webp`);
const SEASONAL_BANNERS = ['lantern','womensday','hungking','doanngo','family','vulan','national','vietwomen','culture'].map(theme => `/seasonal-banners/${theme}.webp`);
const TEACHERS_LIGHT_ART = ['/seasonal-art/teachers-light.webp'];
const SEASONAL_ART = ['tet', 'vacation', 'april', 'children', 'birthday', 'moon', 'school', 'halloween', 'teachers', 'christmas']
  .map(theme => `/seasonal-art/${theme}.webp`);
const SEASONAL_ORNAMENTS = ['tet', 'vacation', 'april', 'children', 'birthday', 'moon', 'school', 'halloween', 'teachers', 'christmas']
  .map(theme => `/seasonal-ornaments/${theme}.png`);
const DASHBOARD_LIGHT_ART = ['christmas','tet','vacation','april','children','school','womensday','hungking','doanngo','family','national','vietwomen','culture'].map(id => `/dashboard-light/${id}.webp`);
const APP_SHELL = ['/global-seasonal.css','/worklog-submit.js','/gentle-scenes.js',...['halloween','moon','lantern','vulan','newyear','birthday','qixi','programmer','eve'].map(id => '/seasonal-motion/gentle/'+id+'.webp?v=1.50.10'),'/seasonal-particles.js','/celebrations.css',...['newyear','wealth','valentine','qixi','kitchen','programmer','eve'].map(id => `/celebrations/${id}.webp`),'/people-autocomplete.js','/unified-progress.js','/unified-experience.css','/dashboard-progress.css','/lib/dashboard-progress.js','/date-fields.js','/date-fields.css','/push-worker.js','/push-notifications.js','/push-notifications.css','/release-experience.css', '/lib/event-countdown.js', '/dashboard-countdown.js','/lib/dashboard-seasonal.js', '/seasonal-dashboard.css','/company-calendar.js', '/company-calendar.css', '/lib/work-holidays.js', '/seasonal-motifs/collection-a.png', '/seasonal-motifs/collection-b.png', '/seasonal-feather.svg', '/seasonal-collection.js', '/seasonal-collection.css', '/lib/seasonal-calendar.js', '/seasonal-shader.js', '/seasonal-scenes.js', '/seasonal-themes.js', '/seasonal-themes.css', '/design-system.css', '/lib/batch-review.js', '/batch-calendar.js', '/batch-calendar.css', '/lib/batch-plan.js', '/logwork-compact.css', '/lib/progress-eta.js', '/stats-scroll-lock.js', '/soft-refresh.js', '/report-storage.js', '/resume-state.js', '/', '/index.html', '/styles.css', '/ui.css', '/mobile-calendar.css', '/motion.css', '/calendar-colors.css', '/mobile-refinements.css', '/lib/calendar-style.js', '/lib/remembered-login.js', '/app.js', '/lib/calendar-reader.js', '/lib/calendar-sources.js', '/lib/calendar-month-model.js', '/calendar-reliable.js', '/calendar-month-modern.css', '/summary.css', '/calendar-interactions.css', '/calendar-interactions.js', '/calendar-viewer.js', '/calendar-viewer.css', '/calendar-scroll-guard.css', '/lib/calendar-scroll-bounds.js', '/calendar-scroll-guard.js', '/branding.js', '/branding.css', '/calendar-hours.css', '/loading-feedback.css', '/calendar-fullscreen.css', '/calendar-resize.css', '/calendar-zoom.css', '/calendar-experience.css', '/lib/calendar-experience.js', '/calendar-zoom.js', '/lib/calendar-zoom.js', '/loading-feedback.js', '/lib/calendar-drafts.js', '/lib/swap-motion.js', '/lib/worklog-summary.js', '/lib/ui-tools.js', '/lib/bulk-allocation.js', '/lib/late-log-warning.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-64.png', '/icons/icon-1024.png', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png', '/icons/icon-192-v1152.png', '/icons/icon-512-v1152.png', '/icons/icon-1024-v1152.png', '/icons/apple-touch-icon-v1152.png', '/icons/favicon-64-v1152.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...APP_SHELL, ...DESKTOP_SHELL, ...SEASONAL_ART, ...SEASONAL_ORNAMENTS, ...TEACHERS_LIGHT_ART, ...SEASONAL_COLLECTION, ...SEASONAL_BANNERS, ...DASHBOARD_LIGHT_ART])));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || (url.pathname === '/api' || url.pathname.startsWith('/api/'))) return;

  // Let the browser handle video range requests; cache HD posters for offline fallback.
  if (url.pathname.startsWith('/seasonal-motion/') && url.pathname.endsWith('.mp4')) return;

  // Network-first giữ UI mới nhất; cache chỉ là fallback PWA khi offline.
  event.respondWith(
    fetch(req, {cache: 'no-cache'}).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => {});
      return response;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('/')))
  );
});
