(() => {
  'use strict';

  const root = document.documentElement;
  const button = document.getElementById('theme-toggle');
  const colorMeta = document.getElementById('page-theme-color');
  const storageKey = 'miveyo-store-theme';
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let manuallySelected = false;

  try {
    const saved = localStorage.getItem(storageKey);
    manuallySelected = saved === 'light' || saved === 'dark';
  } catch (_) {
    manuallySelected = false;
  }

  function applyTheme(theme, persist) {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = next;
    root.style.colorScheme = next;

    if (colorMeta) colorMeta.setAttribute('content', next === 'dark' ? '#101721' : '#ffffff');
    if (button) {
      const dark = next === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
    }

    if (persist) {
      try { localStorage.setItem(storageKey, next); } catch (_) { /* Storage may be unavailable. */ }
      manuallySelected = true;
    }
  }

  const initial = root.dataset.theme || (media && media.matches ? 'dark' : 'light');
  applyTheme(initial, false);

  if (button) {
    button.addEventListener('click', () => {
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (media) {
    const onSystemThemeChange = event => {
      if (!manuallySelected) applyTheme(event.matches ? 'dark' : 'light', false);
    };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemThemeChange);
    else if (typeof media.addListener === 'function') media.addListener(onSystemThemeChange);
  }
})();
