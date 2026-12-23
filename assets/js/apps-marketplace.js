import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

(() => {
  'use strict';
  const config = window.MIVEYO_THEME_STUDIO_CONFIG || {};
  const supabase = createClient(config.supabaseUrl, config.publishableKey, {
    auth: { flowType: 'pkce', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
  });
  const $ = id => document.getElementById(id);
  const MAX_PACKAGE_BYTES = 50 * 1024 * 1024;
  const API_BASE = String(config.appStoreApiUrl || 'https://dnsbrowser-theme-admin.miveyo.workers.dev').replace(/\/$/, '');
  let currentUser = null;
  let rows = [];
  let selectedApp = null;
  let selectedDetails = null;

  function safeText(value, max = 500) { return String(value || '').slice(0, max); }
  function showError(message) { const el = $('apps-error'); el.textContent = message; el.hidden = false; }
  function hideError() { $('apps-error').hidden = true; }
  function formatCount(value) { return new Intl.NumberFormat().format(Math.max(0, Number(value) || 0)); }
  function formatDate(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
  }
  function setAccount(user) {
    currentUser = user || null;
    $('account-button').textContent = user ? 'My account · Sign out' : 'Sign in';
    $('submit-app').textContent = user ? 'Submit an app' : 'Sign in to submit';
  }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('miveyo-store-theme', theme); } catch (_) { }
  }
  function beginMiveyoOAuth() {
    if (!config.oauthClientId || !config.redirectUri || !window.crypto?.subtle) {
      showError('Miveyo sign-in is not configured for this browser.'); return;
    }
    const random = size => {
      const bytes = crypto.getRandomValues(new Uint8Array(size));
      return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    };
    const verifier = random(48), state = random(32);
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(digest => {
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      sessionStorage.setItem('miveyo.theme.oauth.verifier', verifier);
      sessionStorage.setItem('miveyo.theme.oauth.state', state);
      sessionStorage.setItem('miveyo.theme.return-path', '/apps.html');
      const url = new URL(`${config.supabaseUrl}/auth/v1/oauth/authorize`);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('client_id', config.oauthClientId);
      url.searchParams.set('redirect_uri', config.redirectUri);
      url.searchParams.set('scope', config.scopes || 'email profile');
      url.searchParams.set('state', state);
      url.searchParams.set('code_challenge', challenge);
      url.searchParams.set('code_challenge_method', 'S256');
      location.assign(url.toString());
    }).catch(error => showError(`Could not start sign-in: ${error.message}`));
  }

  async function refreshSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) console.warn('[DNS Apps] Session check failed:', error.message);
    setAccount(data?.session?.user || null);
  }

  function publisherName(app) { return safeText(app.publisher?.name || app.author_name || 'Miveyo user', 120); }
  function safePublisherAvatar(value) {
    if (typeof value !== 'string' || !value) return '';
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.hostname === 'drgxwhrlwicukoekxuvp.supabase.co' &&
        url.pathname.startsWith('/storage/v1/object/public/avatars/') && !url.search && !url.hash && !url.username && !url.password ? url.href : '';
    } catch (_) { return ''; }
  }
  function createPublisherAvatar(app, className = 'app-publisher-avatar') {
    const avatar = document.createElement('span');
    avatar.className = className;
    const url = safePublisherAvatar(app.publisher?.avatarUrl);
    if (url) {
      const image = document.createElement('img');
      image.src = url; image.alt = ''; image.loading = 'lazy'; image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => { avatar.textContent = publisherName(app).trim().charAt(0).toUpperCase() || 'M'; }, { once: true });
      avatar.append(image);
    } else avatar.textContent = publisherName(app).trim().charAt(0).toUpperCase() || 'M';
    return avatar;
  }

  function render() {
    const grid = $('apps-grid'), query = $('app-search').value.trim().toLowerCase();
    const sort = $('app-sort').value;
    const visible = rows.filter(row => `${row.name} ${row.description} ${publisherName(row)} ${row.publisher?.username || ''}`.toLowerCase().includes(query));
    visible.sort((a, b) => sort === 'name' ? String(a.name).localeCompare(String(b.name)) : sort === 'popular' ? (Number(b.downloads) || 0) - (Number(a.downloads) || 0) : new Date(b.created_at) - new Date(a.created_at));
    grid.replaceChildren();
    $('apps-empty').hidden = visible.length !== 0;
    if (!visible.length) return;

    for (const app of visible) {
      const card = document.createElement('article');
      card.className = 'apps-card'; card.tabIndex = 0; card.setAttribute('role', 'link');
      card.setAttribute('aria-label', `View ${safeText(app.name, 80)} details`);
      const top = document.createElement('div'); top.className = 'apps-card-top';
      const icon = document.createElement('div'); icon.className = 'apps-icon'; icon.textContent = String(app.name || '▦').trim().charAt(0).toUpperCase() || '▦';
      const titleWrap = document.createElement('div'); titleWrap.className = 'apps-card-title';
      const title = document.createElement('h3'); title.textContent = safeText(app.name, 80);
      const version = document.createElement('span'); version.className = 'apps-version'; version.textContent = `Version ${safeText(app.version, 32)}`;
      titleWrap.append(title, version); top.append(icon, titleWrap);
      const desc = document.createElement('p'); desc.className = 'apps-card-description'; desc.textContent = safeText(app.description, 500);
      const publisher = document.createElement('div'); publisher.className = 'apps-card-publisher';
      publisher.append(createPublisherAvatar(app), Object.assign(document.createElement('span'), { textContent: publisherName(app) }));
      const meta = document.createElement('div'); meta.className = 'apps-card-meta';
      const downloads = document.createElement('span'); downloads.className = 'apps-card-downloads'; downloads.textContent = `${formatCount(app.downloads)} downloads`;
      const details = document.createElement('span'); details.className = 'apps-card-details-link'; details.textContent = 'View details →';
      meta.append(downloads, details);
      card.append(top, desc, publisher, meta);
      card.addEventListener('click', () => openAppDetails(app));
      card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openAppDetails(app); } });
      grid.append(card);
    }
  }

  async function loadCatalog() {
    hideError(); $('apps-grid').innerHTML = '<div class="apps-loading">Loading the app catalogue…</div>';
    try {
      const response = await fetch(`${API_BASE}/api/store/apps`, { method: 'GET', cache: 'no-store', credentials: 'omit' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `The app catalogue could not be loaded (${response.status}).`);
      rows = Array.isArray(data.apps) ? data.apps : [];
      render();
      const requested = new URLSearchParams(location.hash.replace(/^#/, '')).get('app');
      if (requested) {
        const app = rows.find(item => item.id === requested);
        if (app) openAppDetails(app, false);
      }
    } catch (error) {
      $('apps-grid').replaceChildren();
      showError(`${error.message} Check the Cloudflare app-store Worker deployment and Supabase Worker secrets.`);
    }
  }

  function safeScreenshotUrl(value, appId) {
    try {
      const url = new URL(value, location.origin);
      const validPath = url.pathname.startsWith(`/assets/apps/${appId}/`);
      return url.protocol === 'https:' && url.hostname === 'dnsbrowserapp.github.io' && validPath && !url.username && !url.password ? url.href : '';
    } catch (_) { return ''; }
  }

  function setAvatar(target, app) {
    target.replaceChildren();
    target.className = 'app-publisher-avatar app-detail-avatar';
    const url = safePublisherAvatar(app.publisher?.avatarUrl);
    if (url) {
      const image = document.createElement('img'); image.src = url; image.alt = ''; image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => { target.textContent = publisherName(app).trim().charAt(0).toUpperCase() || 'M'; }, { once: true });
      target.append(image);
    } else target.textContent = publisherName(app).trim().charAt(0).toUpperCase() || 'M';
  }

  async function openAppDetails(app, pushHistory = true) {
    if (!app) return;
    selectedApp = app; selectedDetails = null;
    document.querySelector('.apps-catalog')?.setAttribute('hidden', '');
    $('app-detail-page').hidden = false;
    $('app-detail-title').textContent = safeText(app.name, 80);
    $('app-detail-icon').textContent = String(app.name || '▦').trim().charAt(0).toUpperCase() || '▦';
    $('app-detail-tagline').textContent = safeText(app.description, 500);
    $('app-detail-publisher').textContent = publisherName(app);
    $('app-detail-publisher-username').textContent = app.publisher?.username ? `@${safeText(app.publisher.username, 48)}` : 'DNS Browser app publisher';
    setAvatar($('app-detail-publisher-avatar'), app);
    $('app-detail-about-publisher').textContent = publisherName(app);
    $('app-detail-version').textContent = safeText(app.version, 32) || '—';
    $('app-detail-about-version').textContent = $('app-detail-version').textContent;
    $('app-detail-download-stat').textContent = formatCount(app.downloads);
    $('app-detail-updated').textContent = formatDate(app.created_at);
    $('app-detail-id').textContent = app.id;
    $('app-detail-description').textContent = safeText(app.description, 500) || 'No description supplied.';
    $('app-detail-screenshots').replaceChildren();
    $('app-detail-no-screenshots').hidden = false;
    $('app-detail-download').disabled = false;
    $('app-detail-download').textContent = 'Download .mvxp ↓';
    $('app-detail-download').onclick = () => downloadApp(app, $('app-detail-download'));
    if (pushHistory) history.pushState({ appId: app.id }, '', `#app=${encodeURIComponent(app.id)}`);
    document.title = `${safeText(app.name, 80)} | DNS Browser Store`;

    try {
      const response = await fetch(`/apps-data/details/${encodeURIComponent(app.id)}.json?v=${Date.now()}`, { cache: 'no-store' });
      if (response.ok) selectedDetails = await response.json();
    } catch (_) { selectedDetails = null; }
    if (selectedApp?.id !== app.id) return;
    const screenshots = Array.isArray(selectedDetails?.screenshots) ? selectedDetails.screenshots : [];
    const safeShots = screenshots.map(item => ({ url: safeScreenshotUrl(item?.url, app.id), alt: safeText(item?.alt || app.name, 120) })).filter(item => item.url);
    $('app-detail-no-screenshots').hidden = safeShots.length > 0;
    for (const shot of safeShots) {
      const link = document.createElement('a'); link.className = 'app-detail-shot'; link.href = shot.url; link.target = '_blank'; link.rel = 'noopener';
      const image = document.createElement('img'); image.src = shot.url; image.alt = shot.alt; image.loading = 'lazy';
      link.append(image); $('app-detail-screenshots').append(link);
    }
  }

  function showAppCatalog(clearHash = true) {
    selectedApp = null; selectedDetails = null;
    $('app-detail-page').hidden = true;
    document.querySelector('.apps-catalog')?.removeAttribute('hidden');
    document.title = 'DNS Browser Apps | DNS Browser';
    if (clearHash && location.hash.startsWith('#app=')) history.replaceState({}, '', `${location.pathname}${location.search}`);
  }

  async function downloadApp(app, button) {
    const original = button.textContent;
    button.disabled = true; button.textContent = 'Preparing…';
    try {
      const response = await fetch(`${API_BASE}/api/store/apps/${encodeURIComponent(app.id)}/download`, { method: 'GET', cache: 'no-store', credentials: 'omit' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Download failed (${response.status}).`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = objectUrl; link.rel = 'noopener';
      link.download = `${String(app.name || 'dns-browser-app').replace(/[^a-z0-9_-]+/gi, '-')}.mvxp`;
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      const count = Number(response.headers.get('X-App-Download-Count'));
      if (Number.isFinite(count) && count >= 0) app.downloads = count; else app.downloads = (Number(app.downloads) || 0) + 1;
      $('app-detail-download-stat').textContent = formatCount(app.downloads);
      button.textContent = 'Downloaded · Download again ↓';
    } catch (error) { showError(`Download failed: ${error.message}`); button.textContent = original; }
    finally { button.disabled = false; }
  }

  function openSubmitDialog() {
    if (!currentUser) { beginMiveyoOAuth(); return; }
    $('submit-status').textContent = '';
    $('submit-status').className = 'submit-status';
    $('submit-dialog').showModal();
  }

  async function submitApp(event) {
    event.preventDefault();
    if (!currentUser) { beginMiveyoOAuth(); return; }
    const name = $('submit-name').value.trim();
    const description = $('submit-description').value.trim();
    const version = $('submit-version').value.trim();
    const file = $('submit-package').files?.[0];
    const screenshotFiles = Array.from($('submit-screenshots')?.files || []);
    const status = $('submit-status'), button = $('submit-confirm');
    if (!name || !description || !version || !file) { status.textContent = 'Complete every field and choose a .mvxp file.'; status.className = 'submit-status error'; return; }
    if (!file.name.toLowerCase().endsWith('.mvxp') || file.size <= 0 || file.size > MAX_PACKAGE_BYTES) {
      status.textContent = 'Choose a non-empty .mvxp package no larger than 50 MB.'; status.className = 'submit-status error'; return;
    }
    if (screenshotFiles.length > 6) { status.textContent = 'Choose no more than 6 screenshots.'; status.className = 'submit-status error'; return; }
    for (const image of screenshotFiles) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(image.type) || image.size <= 0 || image.size > 8 * 1024 * 1024) {
        status.textContent = `${image.name}: choose a PNG, JPEG or WebP image no larger than 8 MB.`; status.className = 'submit-status error'; return;
      }
    }
    button.disabled = true; button.textContent = 'Uploading…'; status.textContent = 'Uploading your private submission…'; status.className = 'submit-status';
    const path = `${currentUser.id}/${crypto.randomUUID()}.mvxp`;
    let uploaded = false;
    let submitted = false;
    try {
      const { error: uploadError } = await supabase.storage.from('dns-browser-apps').upload(path, file, { cacheControl: '3600', upsert: false, contentType: 'application/zip' });
      if (uploadError) throw uploadError;
      uploaded = true;
      const appId = crypto.randomUUID();
      const metadata = {
        id: appId, owner_id: currentUser.id, name, description, version,
        author_name: safeText(currentUser.user_metadata?.display_name || currentUser.user_metadata?.name || 'Miveyo user', 120),
        package_path: path, package_size: file.size, status: 'pending'
      };
      const { error: insertError } = await supabase.from('dns_browser_apps').insert(metadata);
      if (insertError) throw insertError;
      submitted = true;
      let screenshotMessage = '';
      if (screenshotFiles.length) {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData?.session?.access_token;
          if (!accessToken) throw new Error('Your sign-in session expired.');
          const screenshotForm = new FormData();
          screenshotFiles.forEach(image => screenshotForm.append('screenshots', image, image.name));
          const screenshotResponse = await fetch(`${API_BASE}/api/store/submissions/${encodeURIComponent(appId)}/screenshots`, {
            method: 'POST', headers: { Authorization: `Bearer ${accessToken}` }, body: screenshotForm, cache: 'no-store', credentials: 'omit'
          });
          const screenshotResult = await screenshotResponse.json().catch(() => ({}));
          if (!screenshotResponse.ok) throw new Error(screenshotResult.error || screenshotResponse.statusText);
          screenshotMessage = ` ${screenshotFiles.length} screenshot${screenshotFiles.length === 1 ? '' : 's'} uploaded.`;
        } catch (screenshotError) {
          screenshotMessage = ` The app was submitted successfully, but screenshot upload failed: ${screenshotError.message}. You can add screenshots later in App Moderation.`;
        }
      }
      status.textContent = `Submitted! Your package is private and pending manual review.${screenshotMessage}`;
      status.className = 'submit-status success';
      $('submit-form').reset(); $('submit-version').value = '1.0.0';
    } catch (error) {
      if (uploaded && !submitted) await supabase.storage.from('dns-browser-apps').remove([path]).catch(() => {});
      status.textContent = `Submission failed: ${error.message}`; status.className = 'submit-status error';
    } finally { button.disabled = false; button.textContent = 'Upload for review'; }
  }

  $('account-button').addEventListener('click', async () => {
    if (!currentUser) { beginMiveyoOAuth(); return; }
    const { error } = await supabase.auth.signOut();
    if (error) showError(error.message); else { setAccount(null); }
  });
  $('submit-app').addEventListener('click', openSubmitDialog);
  $('submit-app-top').addEventListener('click', openSubmitDialog);
  $('dialog-close').addEventListener('click', () => $('submit-dialog').close());
  $('submit-form').addEventListener('submit', submitApp);
  $('app-search').addEventListener('input', () => { if (selectedApp) showAppCatalog(false); render(); });
  $('app-sort').addEventListener('change', render);
  $('app-detail-back').addEventListener('click', () => showAppCatalog(true));
  $('theme-toggle').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  window.addEventListener('popstate', () => {
    const id = new URLSearchParams(location.hash.replace(/^#/, '')).get('app');
    if (id) { const app = rows.find(item => item.id === id); if (app) openAppDetails(app, false); }
    else showAppCatalog(false);
  });
  window.addEventListener('hashchange', () => {
    const id = new URLSearchParams(location.hash.replace(/^#/, '')).get('app');
    if (!id) showAppCatalog(false);
  });
  supabase.auth.onAuthStateChange((_event, session) => setAccount(session?.user || null));
  try { setTheme(localStorage.getItem('miveyo-store-theme') === 'dark' ? 'dark' : 'light'); } catch (_) { setTheme('light'); }
  refreshSession().then(loadCatalog).catch(loadCatalog);
})();
