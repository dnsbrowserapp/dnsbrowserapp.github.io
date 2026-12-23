(() => {
  'use strict';

  const root = document.documentElement;
  const panels = [...document.querySelectorAll('[data-store-panel]')];
  const viewButtons = [...document.querySelectorAll('[data-store-view]')];
  const appsFrame = document.getElementById('apps-frame');
  const themesFrame = document.getElementById('themes-frame');
  const search = document.getElementById('store-search');
  const accountButton = document.getElementById('store-account-button');
  const themeToggle = document.getElementById('store-theme-toggle');
  const sidebar = document.getElementById('store-sidebar');
  const mobileToggle = document.getElementById('mobile-nav-toggle');
  const themeNote = document.getElementById('theme-support-note');
  const colorMeta = document.getElementById('page-theme-color');
  let activeView = 'discover';
  let appsFrameReady = false;
  let themesFrameReady = false;
  let accountObserver = null;
  let pendingAppsAction = null;

  function safeFrameDocument(frame) {
    try { return frame?.contentDocument || null; } catch (_) { return null; }
  }

  function clickInside(frame, id) {
    const element = safeFrameDocument(frame)?.getElementById(id);
    if (element) { element.click(); return true; }
    return false;
  }

  function setTheme(theme, persist = true) {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = next;
    root.style.colorScheme = next;
    if (colorMeta) colorMeta.content = next === 'dark' ? '#101722' : '#f7f9fc';
    themeToggle?.setAttribute('aria-pressed', String(next === 'dark'));
    themeToggle?.setAttribute('aria-label', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    themeToggle?.setAttribute('title', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    document.querySelector('.sun-icon')?.style.setProperty('display', next === 'dark' ? 'none' : 'block');
    document.querySelector('.moon-icon')?.style.setProperty('display', next === 'dark' ? 'block' : 'none');
    if (persist) {
      try { localStorage.setItem('miveyo-store-theme', next); } catch (_) { /* Private browsing may disable storage. */ }
    }
    for (const frame of [appsFrame, themesFrame]) {
      const doc = safeFrameDocument(frame);
      if (doc) {
        doc.documentElement.dataset.theme = next;
        doc.documentElement.style.colorScheme = next;
      }
    }
  }

  function setView(view, updateHistory = true) {
    const next = ['discover', 'apps', 'themes'].includes(view) ? view : 'discover';
    activeView = next;
    panels.forEach(panel => { panel.hidden = panel.dataset.storePanel !== next; });
    viewButtons.forEach(button => {
      const active = button.dataset.storeView === next;
      button.classList.toggle('active', active);
      if (button.classList.contains('sidebar-link')) button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    if (next !== 'apps' && search) search.value = '';
    document.body.classList.remove('mobile-nav-open');
    mobileToggle?.setAttribute('aria-expanded', 'false');
    if (updateHistory) {
      const hash = next === 'discover' ? '#discover' : `#${next}`;
      if (location.hash !== hash) history.pushState({ storeView: next }, '', hash);
    }
    if (next === 'themes' && !themesFrameReady) themesFrame?.setAttribute('loading', 'eager');
    if (next === 'apps' && !appsFrameReady) appsFrame?.setAttribute('loading', 'eager');
  }

  function beginTopLevelOAuth(returnPath) {
    const config = window.MIVEYO_THEME_STUDIO_CONFIG || {};
    if (!config.supabaseUrl || !config.oauthClientId || !config.redirectUri || !window.crypto?.subtle) {
      window.alert('Miveyo sign-in is not configured in this browser.');
      return;
    }
    const random = size => {
      const bytes = crypto.getRandomValues(new Uint8Array(size));
      return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    };
    const verifier = random(48);
    const state = random(32);
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(digest => {
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      sessionStorage.setItem('miveyo.theme.oauth.verifier', verifier);
      sessionStorage.setItem('miveyo.theme.oauth.state', state);
      sessionStorage.setItem('miveyo.theme.return-path', returnPath || '/apps.html');
      const url = new URL(`${config.supabaseUrl}/auth/v1/oauth/authorize`);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('client_id', config.oauthClientId);
      url.searchParams.set('redirect_uri', config.redirectUri);
      url.searchParams.set('scope', config.scopes || 'email profile');
      url.searchParams.set('state', state);
      url.searchParams.set('code_challenge', challenge);
      url.searchParams.set('code_challenge_method', 'S256');
      window.location.assign(url.toString());
    }).catch(error => window.alert(`Could not start Miveyo sign-in: ${error.message}`));
  }

  function appAccountIsSignedIn() {
    const text = safeFrameDocument(appsFrame)?.getElementById('account-button')?.textContent || 'Sign in';
    return !/sign\s*in/i.test(text);
  }

  function publishAppFromShell() {
    setView('apps');
    window.setTimeout(() => {
      if (!appsFrameReady) { pendingAppsAction = 'publish'; return; }
      if (!appAccountIsSignedIn()) { beginTopLevelOAuth('/apps.html'); return; }
      if (!clickInside(appsFrame, 'submit-app-top')) clickInside(appsFrame, 'submit-app');
    }, 100);
  }

  function proxyThemeAccountActions(doc) {
    doc.addEventListener('click', event => {
      const eventTarget = event.target;
      const target = eventTarget && typeof eventTarget.closest === 'function' ? eventTarget.closest(
        '#miveyo-auth-button,#tab-customize,#explore-my-themes,#explore-create-theme,#explore-empty-create,#studio-publish'
      ) : null;
      if (!target) return;
      const accountName = doc.getElementById('studio-account-name')?.textContent?.trim() || 'Not signed in';
      const signedIn = accountName !== 'Not signed in';
      if (target.id === 'miveyo-auth-button' && signedIn) return;
      if (signedIn) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (target.id === 'explore-my-themes') sessionStorage.setItem('miveyo.theme.pending-action', 'my-uploads');
      else if (target.id === 'tab-customize' || target.id === 'explore-create-theme' || target.id === 'explore-empty-create') sessionStorage.setItem('miveyo.theme.pending-action', 'customize');
      else if (target.id === 'studio-publish') sessionStorage.setItem('miveyo.theme.pending-action', 'publish');
      beginTopLevelOAuth('/#themes');
    }, true);
  }

  function forwardNativeBrowserEvents() {
    for (const name of ['dnsbrowser-theme-install-result', 'dnsbrowser-current-theme-result', 'dnsbrowser-custom-theme-result']) {
      window.addEventListener(name, event => {
        const frameWindow = themesFrame?.contentWindow;
        if (!frameWindow) return;
        try {
          frameWindow.dispatchEvent(new frameWindow.CustomEvent(name, { detail: event.detail }));
        } catch (error) {
          console.warn(`[Miveyo Store] Could not forward ${name} to Theme Studio:`, error);
        }
      });
    }
  }

  function injectFrameStyle(frame, css, styleId) {
    const doc = safeFrameDocument(frame);
    if (!doc || doc.getElementById(styleId)) return;
    const style = doc.createElement('style');
    style.id = styleId;
    style.textContent = css;
    doc.head.appendChild(style);
  }

  function prepareAppsFrame() {
    const doc = safeFrameDocument(appsFrame);
    if (!doc) return;
    injectFrameStyle(appsFrame, `
      html,body{background:transparent!important;color:var(--app-ink,#172334)!important}
      .apps-header,.apps-hero,.apps-submit,.apps-footer{display:none!important}
      .apps-wrap{width:100%!important;max-width:none!important;margin:0!important}
      .apps-catalog{padding:18px 18px 36px!important;border:0!important}
      .apps-section-head{align-items:center!important;padding:0 2px 9px!important}
      .apps-section-head h2{font-size:20px!important;letter-spacing:-.035em!important}
      .apps-section-head p:not(.eyebrow){font-size:11px!important}
      .apps-toolbar{margin:17px 0 16px!important;gap:12px!important}
      .apps-search{height:42px!important;border-radius:12px!important;background:var(--app-surface)!important}
      .apps-search input{font-size:12px!important}
      .apps-sort{font-size:10px!important}
      .apps-sort select{font-size:11px!important;border-radius:9px!important}
      .apps-grid{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))!important;gap:13px!important}
      .apps-card{min-height:210px!important;padding:17px!important;border-radius:15px!important;box-shadow:0 4px 18px rgba(20,50,80,.035)!important;transition:transform .16s,border-color .16s,box-shadow .16s!important}
      .apps-card:hover{transform:translateY(-2px)!important;border-color:var(--app-blue)!important;box-shadow:0 12px 28px rgba(20,50,80,.09)!important}
      .apps-icon{width:47px!important;height:47px!important;border-radius:14px!important;font-size:20px!important;font-weight:850!important;background:var(--app-blue-soft)!important}
      .apps-card h3{font-size:14px!important}
      .apps-card p{font-size:11px!important;line-height:1.65!important}
      .apps-card-meta{font-size:9px!important}
      .apps-card-meta button{padding:7px 10px!important;border:1px solid var(--app-line)!important;border-radius:8px!important;background:var(--app-blue-soft)!important;color:var(--app-blue)!important;font-size:10px!important}
      .apps-empty{border:1px dashed var(--app-line)!important;border-radius:14px!important;background:var(--app-surface)!important}
      .apps-error{margin:0 0 12px!important;padding:10px 12px!important;border:1px solid #d99a9a!important;border-radius:10px!important;background:#fff2f2!important}
      .apps-dialog{z-index:1000!important}
      @media(max-width:560px){.apps-catalog{padding:12px 9px 28px!important}.apps-toolbar{align-items:stretch!important}.apps-grid{grid-template-columns:1fr!important}}
    `, 'miveyo-unified-app-frame-style');
    doc.documentElement.dataset.theme = root.dataset.theme || 'light';
    doc.documentElement.style.colorScheme = root.dataset.theme || 'light';
    appsFrameReady = true;
    const innerAccount = doc.getElementById('account-button');
    if (accountObserver) accountObserver.disconnect();
    if (innerAccount && accountButton) {
      const syncAccount = () => { accountButton.textContent = innerAccount.textContent || 'Sign in'; };
      syncAccount();
      accountObserver = new MutationObserver(syncAccount);
      accountObserver.observe(innerAccount, { childList: true, characterData: true, subtree: true });
    }
    if (search?.value) forwardSearch(search.value);
    if (pendingAppsAction) {
      const action = pendingAppsAction;
      pendingAppsAction = null;
      window.setTimeout(() => {
        if (action === 'publish') publishAppFromShell();
        else if (action === 'account') {
          if (!appAccountIsSignedIn()) beginTopLevelOAuth('/apps.html');
          else clickInside(appsFrame, 'account-button');
        }
      }, 50);
    }
  }

  function prepareThemesFrame() {
    const doc = safeFrameDocument(themesFrame);
    if (!doc) return;
    injectFrameStyle(themesFrame, `
      html,body{background:transparent!important}
      .site-header,.site-footer{display:none!important}
      #store-app{min-height:0!important}
      #main{padding-top:0!important}
      .store-section{padding:18px 0 36px!important}
      .container{width:min(1180px,calc(100% - 28px))!important}
      .store-heading{padding-top:0!important}
      .toast{z-index:1000!important}
    `, 'miveyo-unified-theme-frame-style');
    doc.documentElement.dataset.theme = root.dataset.theme || 'light';
    doc.documentElement.style.colorScheme = root.dataset.theme || 'light';
    proxyThemeAccountActions(doc);
    try {
      const bridge = window.CefSharp || window.cefSharp;
      if (bridge && typeof bridge.PostMessage === 'function') {
        if (!doc.defaultView.CefSharp) doc.defaultView.CefSharp = bridge;
        if (!doc.defaultView.cefSharp) doc.defaultView.cefSharp = bridge;
      }
    } catch (error) { console.warn('[Miveyo Store] CefSharp bridge could not be forwarded to Theme Studio:', error); }
    themesFrameReady = true;
    window.setTimeout(() => {
      const currentDoc = safeFrameDocument(themesFrame);
      if (!currentDoc) return;
      if (themeNote) themeNote.hidden = !currentDoc.documentElement.classList.contains('browser-unsupported');
      const pending = sessionStorage.getItem('miveyo.theme.pending-action');
      if (pending === 'customize' && currentDoc.getElementById('studio-account-name')?.textContent?.trim() !== 'Not signed in') {
        currentDoc.getElementById('tab-customize')?.click();
        sessionStorage.removeItem('miveyo.theme.pending-action');
      }
    }, 1400);
    const unsupported = doc.documentElement.classList.contains('browser-unsupported');
    if (themeNote) themeNote.hidden = !unsupported;
  }

  function forwardSearch(value) {
    const doc = safeFrameDocument(appsFrame);
    const input = doc?.getElementById('app-search');
    if (input) {
      input.value = value;
      input.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
    }
  }

  viewButtons.forEach(button => button.addEventListener('click', event => {
    event.preventDefault();
    setView(button.dataset.storeView);
  }));

  document.querySelectorAll('[data-action="publish-app"]').forEach(button => {
    button.addEventListener('click', publishAppFromShell);
  });

  accountButton?.addEventListener('click', () => {
    setView('apps');
    window.setTimeout(() => {
      if (!appsFrameReady) { pendingAppsAction = 'account'; return; }
      if (!appAccountIsSignedIn()) beginTopLevelOAuth('/apps.html');
      else clickInside(appsFrame, 'account-button');
    }, 100);
  });

  search?.addEventListener('input', () => {
    setView('apps', false);
    if (location.hash !== '#apps') history.replaceState({ storeView: 'apps' }, '', '#apps');
    forwardSearch(search.value);
  });

  themeToggle?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  mobileToggle?.addEventListener('click', () => {
    const open = !document.body.classList.contains('mobile-nav-open');
    document.body.classList.toggle('mobile-nav-open', open);
    mobileToggle.setAttribute('aria-expanded', String(open));
  });

  appsFrame?.addEventListener('load', prepareAppsFrame);
  themesFrame?.addEventListener('load', prepareThemesFrame);
  forwardNativeBrowserEvents();

  window.addEventListener('hashchange', () => {
    const hash = location.hash.toLowerCase();
    setView(hash === '#apps' ? 'apps' : hash === '#themes' ? 'themes' : 'discover', false);
  });
  window.addEventListener('popstate', () => {
    const hash = location.hash.toLowerCase();
    setView(hash === '#apps' ? 'apps' : hash === '#themes' ? 'themes' : 'discover', false);
  });

  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      search?.focus();
    }
    if (event.key === 'Escape' && document.body.classList.contains('mobile-nav-open')) {
      document.body.classList.remove('mobile-nav-open');
      mobileToggle?.setAttribute('aria-expanded', 'false');
    }
  });

  try { setTheme(localStorage.getItem('miveyo-store-theme') === 'dark' ? 'dark' : 'light', false); }
  catch (_) { setTheme('light', false); }

  const initialHash = location.hash.toLowerCase();
  const initialView = initialHash === '#apps' ? 'apps' : initialHash === '#themes' ? 'themes' : 'discover';
  setView(initialView, false);
  console.info('[Miveyo Store] Unified storefront initialized.');
})();
