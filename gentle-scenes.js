// Use a single muted loop for the visible Light Mode banner. The static image
// stays in place during loading, offline use and reduced-motion playback.
window.QuickJiraGentleScenes = (() => {
  'use strict';
  const original = window.QuickJiraSeasonalScenes;
  const themes = window.QuickJiraDashboardSeasonal.gentle;
  const root = document.documentElement;
  const slots = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const light = id => root.dataset.theme === 'light' && themes.includes(id);
  function labels(id) {
    return light(id) ? ['Chuyển động nhẹ', 'Chuyển động nhẹ và ánh sao'] : null;
  }
  function sync(slot) {
    const {node, video, poster} = slot;
    if (!video) return;
    const panel = node.closest('#seasonalPreview');
    const owner = panel || root;
    const boot = document.getElementById('bootSplash');
    const starting = boot?.isConnected && !boot.classList.contains('leaving');
    const enabled = owner.hasAttribute('data-seasonal-motion') && !reduced.matches;
    const active = enabled && !document.hidden && node.isConnected && slot.visible &&
      (panel ? panel.closest('dialog[open]') :
        node.id === 'seasonalBootScene' ? starting :
        !starting && !document.querySelector('dialog[open],.settings-overlay[aria-hidden="false"]'));
    node.toggleAttribute('data-playing', !!active);
    if (!enabled) {
      poster.hidden = false;
      video.hidden = true;
    }
    if (!active) {
      if (slot.active) video.pause();
      slot.active = false;
      return;
    }
    if (slot.active) return;
    slot.active = true;
    if (!video.hasAttribute('src')) video.src = slot.path + '.mp4';
    video.hidden = false;
    video.play().catch(() => {
      if (slot.video === video && video.paused) poster.hidden = false;
    });
  }
  const observer = typeof IntersectionObserver === 'undefined' ? null :
    new IntersectionObserver(changes => {
      for (const change of changes) {
        const slot = slots.get(change.target);
        if (slot) { slot.visible = change.isIntersecting; sync(slot); }
      }
    });
  function mount(node, id, effect) {
    if (!node) return;
    const old = slots.get(node);
    if (old?.video) {
      observer?.unobserve(node);
      old.video.pause();
      old.video.removeAttribute('src');
      old.video.load();
    }
    slots.delete(node);
    node.removeAttribute('data-playing');
    node.classList.remove('gentle-banner','gentle-stars');
    if (!themes.includes(id)) return original.mount(node,id,effect);
    const slot = { node,id,effect,visible: !observer, light:light(id) };
    slots.set(node,slot);
    if (!slot.light) return original.mount(node,id,effect);
    slot.path = '/seasonal-motion/gentle/' + id;
    const poster = slot.poster = document.createElement('img');
    poster.alt = '';
    poster.src = slot.path + '.webp';
    const video = slot.video = document.createElement('video');
    video.loop = video.muted = video.defaultMuted = video.playsInline = true;
    video.disablePictureInPicture = true;
    video.preload = 'none';
    video.hidden = true;
    video.onplaying = () => { if (slot.active) poster.hidden = true; else video.pause(); };
    video.onerror = () => { poster.hidden = false; video.hidden = true; };
    node.replaceChildren(video,poster);
    node.classList.add('gentle-banner');
    node.classList.toggle('gentle-stars',effect === 1);
    observer?.observe(node);
    original.refresh();
    sync(slot);
  }
  function refresh() {
    original.refresh();
    for (const slot of [...slots.values()]) {
      if (slot.light !== light(slot.id)) {
        mount(slot.node,slot.id,slot.effect);
        if (slot.node.id === 'seasonalPreviewScene') {
          const names = labels(slot.id) || window.QuickJiraSeasonal.themes[slot.id].effects;
          const select = document.getElementById('seasonalEffect');
          Array.from(select.options).forEach((option,i) => option.text = names[i]);
        }
      } else sync(slot);
    }
  }
  const watcher = new MutationObserver(refresh);
  watcher.observe(root,{attributes:true,attributeFilter:['data-theme','data-seasonal-motion']});
  // Dynamically created dialogs also suspend playback.
  const dialogs = new MutationObserver(changes => {
    if (changes.some(c => c.type === 'attributes' || [...c.addedNodes, ...c.removedNodes].some(el => el.matches?.('dialog')))) refresh();
  });
  dialogs.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
  document.querySelectorAll('.settings-overlay,#bootSplash,#seasonalPreview').forEach(el =>
    watcher.observe(el,{attributes:true,attributeFilter:['open','class','aria-hidden','data-seasonal-motion']}));
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  window.addEventListener('online',() => {
    for (const slot of slots.values()) if (slot.video?.error) {
      slot.video.load(); slot.active = false; sync(slot);
    }
  });
  return { ...original, mount, refresh, labels };
})();
