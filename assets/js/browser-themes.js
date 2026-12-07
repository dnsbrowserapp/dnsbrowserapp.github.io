/* Load after app-store.js. Supports the complete built-in DNS Browser palette list. */
(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const allowedIds = new Set([
    'classic', 'ruby', 'ocean', 'emerald', 'violet',
    'megumin', 'sakura', 'amethyst', 'midnight', 'arctic',
    'sunset', 'amber', 'rosewood', 'mint', 'graphite'
  ]);

  const grid = $('#browser-theme-grid');
  const loading = $('#browser-theme-loading');
  const empty = $('#browser-theme-empty');
  const tabs = $$('[data-theme-type]');
  const panels = $$('[data-theme-panel]');
  const themes = new Map();
  let currentThemeId = null;
  let pendingThemeId = null;
  let toastTimer = 0;
  let pendingApplyTimer = 0;
  const APPLY_TIMEOUT_MS = 15000;

  const el = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  const getBridge = () => {
    const bridge = window.CefSharp || window.cefSharp;
    return bridge && typeof bridge.PostMessage === 'function' ? bridge : null;
  };

  function notify(message, type = 'info') {
    let toast = $('.browser-theme-toast');
    if (!toast) {
      toast = el('div', 'browser-theme-toast');
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.className = `browser-theme-toast show ${type}`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 5000);
  }

  function setThemeType(type) {
    tabs.forEach(tab => {
      const active = tab.dataset.themeType === type;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => {
      panel.hidden = panel.dataset.themePanel !== type;
    });
  }

  tabs.forEach(tab => tab.addEventListener('click', () => setThemeType(tab.dataset.themeType)));
  $$('[data-open-theme-type]').forEach(link => {
    link.addEventListener('click', () => setThemeType(link.dataset.openThemeType));
  });

  function createThemeCard(theme) {
    const card = el('article', 'browser-theme-card');
    card.dataset.browserThemeCard = theme.id;

    const preview = el('div', 'browser-theme-preview');
    ['light', 'dark'].forEach(mode => {
      const colors = theme.preview[mode];
      const sample = el('div', 'browser-theme-sample');
      sample.style.cssText =
        `--sample-window:${colors.window};` +
        `--sample-rail:${colors.rail};` +
        `--sample-surface:${colors.surface};` +
        `--sample-selected:${colors.selected};` +
        `--sample-accent:${theme.accent};`;

      const label = el('span', 'browser-theme-mode-label', mode);
      const top = el('div', 'browser-theme-mini-top');
      top.append(el('i', 'browser-theme-mini-dot'), el('i', 'browser-theme-mini-line'));

      const layout = el('div', 'browser-theme-mini-layout');
      const rail = el('div', 'browser-theme-mini-rail');
      rail.append(el('i'), el('i', 'selected'), el('i'));

      const main = el('div', 'browser-theme-mini-main');
      main.append(el('div', 'browser-theme-mini-address'), el('div', 'browser-theme-mini-tab'));
      const content = el('div', 'browser-theme-mini-content');
      content.append(el('i'), el('i'), el('i'));
      main.append(content);

      layout.append(rail, main);
      sample.append(label, top, layout);
      preview.append(sample);
    });

    const info = el('div', 'browser-theme-card-info');
    const titleRow = el('div', 'browser-theme-title-row');
    titleRow.append(el('h3', '', theme.name), el('span', 'browser-theme-kind', 'Browser palette'));
    const description = el('p', '', theme.description);
    const footer = el('div', 'browser-theme-card-bottom');
    footer.append(el('span', 'browser-theme-status', 'Built-in preset'));

    const button = el('button', 'browser-theme-action', 'Use theme →');
    button.type = 'button';
    button.dataset.browserTheme = theme.id;
    footer.append(button);

    info.append(titleRow, description, footer);
    card.append(preview, info);
    return card;
  }

  function refreshCards() {
    if (!grid) return;
    const hasBridge = !!getBridge();

    grid.querySelectorAll('[data-browser-theme-card]').forEach(card => {
      const id = card.dataset.browserThemeCard;
      const button = card.querySelector('[data-browser-theme]');
      const status = card.querySelector('.browser-theme-status');
      const active = id === currentThemeId;
      const busy = id === pendingThemeId;

      card.classList.toggle('is-current', active);
      status.textContent = active ? 'Currently selected' : 'Built-in preset';
      button.disabled = busy || pendingThemeId !== null || !hasBridge || active;
      button.textContent = busy
        ? 'Applying…'
        : active
          ? 'Current theme ✓'
          : hasBridge
            ? 'Use theme →'
            : 'Open in DNS Browser';
    });
  }

  function validPreview(theme) {
    if (!theme || !allowedIds.has(theme.id) || !/^#[0-9a-f]{6}$/i.test(theme.accent || '')) return false;
    return ['light', 'dark'].every(mode =>
      ['window', 'rail', 'surface', 'selected'].every(key =>
        /^#[0-9a-f]{6}$/i.test(theme.preview?.[mode]?.[key] || '')
      )
    );
  }

  async function loadThemes() {
    if (!grid || grid.dataset.loaded) return;
    grid.dataset.loaded = '1';

    try {
      const response = await fetch(`browser-themes/catalog.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Catalogue request failed (${response.status})`);
      const data = await response.json();
      if (!Array.isArray(data.themes)) throw new Error('Invalid browser theme catalogue');

      data.themes.forEach(theme => {
        if (validPreview(theme)) themes.set(theme.id, theme);
      });

      [...themes.values()].forEach(theme => grid.append(createThemeCard(theme)));
      if (loading) loading.hidden = true;
      if (empty) empty.hidden = themes.size > 0;
      refreshCards();

      const bridge = getBridge();
      if (bridge) bridge.PostMessage({ type: 'dnsbrowser_get_browser_theme' });
    } catch (error) {
      console.error('[DNS STORE] Browser themes:', error);
      if (loading) loading.hidden = true;
      if (empty) {
        empty.hidden = false;
        empty.textContent = 'Could not load browser themes. Refresh the page and try again.';
      }
    }
  }

  if (grid) {
    grid.addEventListener('click', event => {
      const button = event.target.closest('[data-browser-theme]');
      if (!button || button.disabled) return;

      const id = button.dataset.browserTheme;
      if (!themes.has(id)) return;

      const bridge = getBridge();
      if (!bridge) {
        notify('Open this store inside DNS Browser 3.0 to apply a browser theme.', 'error');
        return;
      }

      pendingThemeId = id;
      refreshCards();
      window.clearTimeout(pendingApplyTimer);
      pendingApplyTimer = window.setTimeout(() => {
        if (pendingThemeId !== id) return;
        pendingThemeId = null;
        refreshCards();
        notify('DNS Browser did not confirm the theme change. Check that its webuin theme bridge is installed, then try again.', 'error');
      }, APPLY_TIMEOUT_MS);

      try {
        bridge.PostMessage({ type: 'dnsbrowser_apply_browser_theme', themeId: id });
      } catch (error) {
        console.error('[DNS STORE] Browser theme request failed:', error);
        window.clearTimeout(pendingApplyTimer);
        pendingApplyTimer = 0;
        pendingThemeId = null;
        refreshCards();
        notify('Could not communicate with DNS Browser. Try again.', 'error');
      }
    });
  }

  window.addEventListener('dnsbrowser-browser-theme-result', event => {
    const result = event.detail || {};
    const id = typeof result.themeId === 'string' ? result.themeId : '';

    if (result.isQuery) {
      currentThemeId = result.success && allowedIds.has(id) ? id : null;
      refreshCards();
      return;
    }

    window.clearTimeout(pendingApplyTimer);
    pendingApplyTimer = 0;
    pendingThemeId = null;
    if (result.success && allowedIds.has(id)) {
      currentThemeId = id;
      notify(`${themes.get(id)?.name || id} is now applied. Your Light/Dark mode was left unchanged.`, 'success');
    } else {
      notify(result.message || 'Could not apply browser theme.', 'error');
    }
    refreshCards();
  });

  loadThemes();
})();
