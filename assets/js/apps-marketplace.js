import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

(() => {
  'use strict';
  const config = window.MIVEYO_THEME_STUDIO_CONFIG || {};
  const supabase = createClient(config.supabaseUrl, config.publishableKey, {
    auth: { flowType: 'pkce', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
  });
  const $ = id => document.getElementById(id);
  const BUCKET = 'dns-browser-apps';
  const MAX_PACKAGE_BYTES = 50 * 1024 * 1024;
  let currentUser = null;
  let rows = [];

  function safeText(value, max = 500) { return String(value || '').slice(0, max); }
  function showError(message) { const el = $('apps-error'); el.textContent = message; el.hidden = false; }
  function hideError() { $('apps-error').hidden = true; }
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

  function render() {
    const grid = $('apps-grid'), query = $('app-search').value.trim().toLowerCase();
    const sort = $('app-sort').value;
    const visible = rows.filter(row => `${row.name} ${row.description} ${row.author_name}`.toLowerCase().includes(query));
    visible.sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name) : new Date(b.created_at) - new Date(a.created_at));
    grid.replaceChildren();
    $('apps-empty').hidden = visible.length !== 0;
    if (!visible.length) return;
    for (const app of visible) {
      const card = document.createElement('article'); card.className = 'apps-card';
      const top = document.createElement('div'); top.className = 'apps-card-top';
      const icon = document.createElement('div'); icon.className = 'apps-icon'; icon.textContent = '▦';
      const titleWrap = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = safeText(app.name,80);
      const version = document.createElement('span'); version.className = 'apps-version'; version.textContent = `Version ${safeText(app.version,32)}`;
      titleWrap.append(title,version); top.append(icon,titleWrap);
      const desc = document.createElement('p'); desc.textContent = safeText(app.description,500);
      const meta = document.createElement('div'); meta.className = 'apps-card-meta';
      const author = document.createElement('span'); author.textContent = `By ${safeText(app.author_name,120)}`;
      const download = document.createElement('button'); download.type = 'button'; download.textContent = 'Download .mvxp ↓';
      download.addEventListener('click', () => downloadApp(app, download));
      meta.append(author,download); card.append(top,desc,meta); grid.append(card);
    }
  }

  async function loadCatalog() {
    hideError(); $('apps-grid').innerHTML = '<div class="apps-loading">Loading the app catalogue…</div>';
    const { data, error } = await supabase.from('dns_browser_apps')
      .select('id,name,description,version,author_name,package_path,package_size,created_at')
      .eq('status','published').order('created_at',{ascending:false}).limit(100);
    if (error) { $('apps-grid').replaceChildren(); showError(`Could not load apps: ${error.message}. Make sure the DNS Browser Apps SQL migration has been applied.`); return; }
    rows = data || []; render();
  }

  async function downloadApp(app, button) {
    button.disabled = true; button.textContent = 'Preparing…';
    try {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(app.package_path, 120, { download: `${app.name.replace(/[^a-z0-9_-]+/gi,'-')}.mvxp` });
      if (error || !data?.signedUrl) throw error || new Error('Could not create a package download link.');
      const link = document.createElement('a'); link.href = data.signedUrl; link.rel = 'noopener'; link.download = `${app.name}.mvxp`;
      document.body.append(link); link.click(); link.remove();
      button.textContent = 'Download again ↓';
    } catch (error) { showError(`Download failed: ${error.message}`); button.textContent = 'Retry download ↓'; }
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
    const status = $('submit-status'), button = $('submit-confirm');
    if (!name || !description || !version || !file) { status.textContent = 'Complete every field and choose a .mvxp file.'; status.className = 'submit-status error'; return; }
    if (!file.name.toLowerCase().endsWith('.mvxp') || file.size <= 0 || file.size > MAX_PACKAGE_BYTES) {
      status.textContent = 'Choose a non-empty .mvxp package no larger than 50 MB.'; status.className = 'submit-status error'; return;
    }
    button.disabled = true; button.textContent = 'Uploading…'; status.textContent = 'Uploading your private submission…'; status.className = 'submit-status';
    const path = `${currentUser.id}/${crypto.randomUUID()}.mvxp`;
    let uploaded = false;
    try {
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path,file,{cacheControl:'3600',upsert:false,contentType:'application/zip'});
      if (uploadError) throw uploadError;
      uploaded = true;
      const metadata = {
        owner_id: currentUser.id, name, description, version,
        author_name: safeText(currentUser.user_metadata?.display_name || currentUser.user_metadata?.name || 'Miveyo user',120),
        package_path: path, package_size: file.size, status: 'pending'
      };
      const { error: insertError } = await supabase.from('dns_browser_apps').insert(metadata);
      if (insertError) throw insertError;
      status.textContent = 'Submitted! Your package is private and pending manual review.'; status.className = 'submit-status success';
      $('submit-form').reset(); $('submit-version').value = '1.0.0';
    } catch (error) {
      if (uploaded) await supabase.storage.from(BUCKET).remove([path]).catch(() => {});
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
  $('app-search').addEventListener('input', render);
  $('app-sort').addEventListener('change', render);
  $('theme-toggle').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  supabase.auth.onAuthStateChange((_event, session) => setAccount(session?.user || null));

  try { setTheme(localStorage.getItem('miveyo-store-theme') === 'dark' ? 'dark' : 'light'); } catch (_) { setTheme('light'); }
  refreshSession().then(loadCatalog).catch(loadCatalog);
})();
