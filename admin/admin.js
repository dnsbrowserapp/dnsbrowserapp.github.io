(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const API_BASE = (document.querySelector('meta[name="dns-theme-admin-api"]')?.content || '').replace(/\/$/, '');
  const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

  const loginScreen = $('#login-screen');
  const dashboard = $('#dashboard');
  const loginForm = $('#login-form');
  const loginPassword = $('#admin-password');
  const loginButton = $('#login-button');
  const loginError = $('#login-error');
  const themeForm = $('#theme-form');
  const themeList = $('#theme-list');
  const themeCount = $('#theme-count');
  const themeName = $('#theme-name');
  const themeId = $('#theme-id');
  const themeCategory = $('#theme-category');
  const themeDescription = $('#theme-description');
  const themeImage = $('#theme-image');
  const imagePreviewWrap = $('#image-preview-wrap');
  const imagePreview = $('#image-preview');
  const imagePreviewName = $('#image-preview-name');
  const imagePreviewSize = $('#image-preview-size');
  const imageRequiredLabel = $('#image-required-label');
  const editorHeading = $('#editor-heading');
  const editorMode = $('#editor-mode');
  const saveButton = $('#save-theme-button');
  const formStatus = $('#form-status');
  const descriptionCount = $('#description-count');
  const toast = $('#admin-toast');
  const deleteDialog = $('#delete-dialog');
  const deleteDescription = $('#delete-description');
  const confirmDelete = $('#confirm-delete');

  let sessionToken = null;
  let currentThemes = [];
  let editingId = null;
  let pendingDeleteId = null;
  let previewObjectUrl = null;

  function showToast(message, type = '') {
    if (!toast) return;
    toast.textContent = message;
    toast.className = 'toast show' + (type ? ' ' + type : '');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 4200);
  }

  function setFormStatus(message, type = '') {
    formStatus.textContent = message;
    formStatus.className = 'form-status' + (type ? ' ' + type : '');
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function imageUrlIsTrusted(value, id) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.hostname === 'dnsbrowserapp.github.io' && url.pathname.startsWith(`/themes/${id}/`);
    } catch (_) {
      return false;
    }
  }

  async function api(path, options = {}) {
    if (!API_BASE || API_BASE.includes('REPLACE-WITH-YOUR-WORKER')) {
      throw new Error('Set the Cloudflare Worker URL in admin/index.html before using the dashboard.');
    }
    const headers = new Headers(options.headers || {});
    if (sessionToken) headers.set('Authorization', `Bearer ${sessionToken}`);
    const response = await fetch(API_BASE + path, { ...options, headers });
    let data = {};
    try { data = await response.json(); } catch (_) { /* non-JSON response */ }
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  }

  async function login(password) {
    const response = await fetch(API_BASE + '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Invalid password.');
    if (!data.token) throw new Error('The authentication service returned no session token.');
    return data.token;
  }

  function showDashboard() {
    loginScreen.hidden = true;
    dashboard.hidden = false;
  }

  function showLogin() {
    sessionToken = null;
    dashboard.hidden = true;
    loginScreen.hidden = false;
    loginPassword.value = '';
    loginPassword.focus();
  }

  function resetForm() {
    themeForm.reset();
    editingId = null;
    delete themeId.dataset.userEdited;
    themeId.disabled = false;
    editorHeading.textContent = 'Add a new theme';
    editorMode.textContent = 'NEW THEME';
    imageRequiredLabel.textContent = 'Required';
    saveButton.innerHTML = 'Publish theme <span>→</span>';
    setFormStatus('');
    updateDescriptionCount();
    clearImagePreview();
  }

  function clearImagePreview(clearInput = true) {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
    imagePreview.removeAttribute('src');
    imagePreviewWrap.hidden = true;
    if (clearInput) themeImage.value = '';
  }

  function updateDescriptionCount() {
    descriptionCount.textContent = String(themeDescription.value.length);
  }

  function selectedImagePreview(file) {
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      themeImage.value = '';
      showToast('Choose a PNG or JPEG image.', 'error');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      themeImage.value = '';
      showToast('Image must be 15 MB or smaller.', 'error');
      return;
    }
    clearImagePreview(false);
    previewObjectUrl = URL.createObjectURL(file);
    imagePreview.src = previewObjectUrl;
    imagePreviewName.textContent = file.name;
    imagePreviewSize.textContent = formatBytes(file.size);
    imagePreviewWrap.hidden = false;
  }

  function renderThemes() {
    themeList.replaceChildren();
    currentThemes = Array.isArray(currentThemes) ? currentThemes : [];
    themeCount.textContent = `${currentThemes.length} ${currentThemes.length === 1 ? 'theme' : 'themes'}`;

    if (!currentThemes.length) {
      const empty = document.createElement('div');
      empty.className = 'list-empty';
      empty.textContent = 'No themes published yet. Add your first wallpaper using the form.';
      themeList.appendChild(empty);
      return;
    }

    currentThemes.forEach(theme => {
      const row = document.createElement('article');
      row.className = 'theme-row';
      const image = document.createElement('img');
      image.src = imageUrlIsTrusted(theme.imageUrl, theme.id) ? theme.imageUrl : '';
      image.alt = `${theme.name} wallpaper`;
      const copy = document.createElement('div');
      copy.className = 'theme-row-copy';
      const name = document.createElement('strong');
      name.textContent = theme.name;
      const meta = document.createElement('small');
      meta.textContent = `${theme.category} · ${theme.id}`;
      copy.append(name, meta);
      const actions = document.createElement('div');
      actions.className = 'row-actions';
      const edit = document.createElement('button');
      edit.type = 'button'; edit.title = 'Edit theme'; edit.setAttribute('aria-label', `Edit ${theme.name}`); edit.textContent = '✎';
      edit.addEventListener('click', () => editTheme(theme.id));
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'remove-theme'; remove.title = 'Remove theme'; remove.setAttribute('aria-label', `Remove ${theme.name}`); remove.textContent = '×';
      remove.addEventListener('click', () => askDelete(theme));
      actions.append(edit, remove);
      row.append(image, copy, actions);
      themeList.appendChild(row);
    });
  }

  async function loadThemes() {
    themeList.innerHTML = '<div class="list-loading">Refreshing catalogue…</div>';
    const data = await api('/api/catalog', { method: 'GET', cache: 'no-store' });
    currentThemes = Array.isArray(data.themes) ? data.themes : [];
    renderThemes();
  }

  function editTheme(id) {
    const theme = currentThemes.find(item => item.id === id);
    if (!theme) return;
    resetForm();
    editingId = id;
    themeName.value = theme.name || '';
    themeId.value = theme.id || '';
    themeId.disabled = true;
    themeCategory.value = theme.category || 'Other';
    themeDescription.value = theme.description || '';
    editorHeading.textContent = 'Edit theme';
    editorMode.textContent = 'EDITING';
    imageRequiredLabel.textContent = 'Optional · leave blank to keep current wallpaper';
    saveButton.innerHTML = 'Save changes <span>→</span>';
    if (theme.imageUrl && imageUrlIsTrusted(theme.imageUrl, theme.id)) {
      imagePreview.src = theme.imageUrl;
      imagePreviewName.textContent = 'Current wallpaper';
      imagePreviewSize.textContent = 'Upload a new image to replace it';
      imagePreviewWrap.hidden = false;
    }
    updateDescriptionCount();
    setFormStatus('Editing an existing theme. You can update its details or replace the wallpaper.');
    themeName.focus();
  }

  function askDelete(theme) {
    pendingDeleteId = theme.id;
    deleteDescription.textContent = `“${theme.name}” will be removed from the public catalogue and its wallpaper file will be deleted from the repository.`;
    if (typeof deleteDialog.showModal === 'function') deleteDialog.showModal();
    else if (window.confirm(`Remove ${theme.name}?`)) performDelete();
  }

  async function performDelete() {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    confirmDelete.disabled = true;
    confirmDelete.textContent = 'Removing…';
    try {
      await api('/api/themes/' + encodeURIComponent(id), { method: 'DELETE' });
      if (deleteDialog.open) deleteDialog.close();
      showToast('Theme removed from the catalogue.', 'success');
      if (editingId === id) resetForm();
      pendingDeleteId = null;
      await loadThemes();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      confirmDelete.disabled = false;
      confirmDelete.textContent = 'Remove theme';
    }
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    loginError.hidden = true;
    if (!API_BASE || API_BASE.includes('REPLACE-WITH-YOUR-WORKER')) {
      loginError.textContent = 'The admin API is not configured yet. Set the Worker URL in admin/index.html.';
      loginError.hidden = false;
      return;
    }
    loginButton.disabled = true;
    loginButton.textContent = 'Verifying…';
    try {
      sessionToken = await login(loginPassword.value);
      loginPassword.value = '';
      showDashboard();
      await loadThemes();
    } catch (error) {
      sessionToken = null;
      loginError.textContent = error.message;
      loginError.hidden = false;
    } finally {
      loginButton.disabled = false;
      loginButton.innerHTML = 'Unlock dashboard <span>→</span>';
    }
  });

  themeName.addEventListener('input', () => {
    if (!editingId && !themeId.dataset.userEdited) {
      themeId.value = themeName.value.toLowerCase().trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
    }
  });
  themeId.addEventListener('input', () => { themeId.dataset.userEdited = 'true'; });
  themeDescription.addEventListener('input', updateDescriptionCount);
  themeImage.addEventListener('change', () => selectedImagePreview(themeImage.files?.[0]));
  $('#clear-image-button').addEventListener('click', clearImagePreview);
  $('#reset-form-button').addEventListener('click', resetForm);

  themeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const file = themeImage.files?.[0] || null;
    if (!editingId && !file) {
      setFormStatus('Choose a wallpaper image before publishing a new theme.', 'error');
      return;
    }
    if (file && (!['image/png', 'image/jpeg'].includes(file.type) || file.size > MAX_IMAGE_BYTES)) {
      setFormStatus('Use a PNG or JPEG image up to 15 MB.', 'error');
      return;
    }

    const form = new FormData();
    form.set('id', themeId.value.trim());
    form.set('name', themeName.value.trim());
    form.set('category', themeCategory.value);
    form.set('description', themeDescription.value.trim());
    if (file) form.set('image', file, file.name);

    saveButton.disabled = true;
    saveButton.textContent = file ? 'Uploading wallpaper…' : 'Saving details…';
    setFormStatus('Uploading and committing changes to the theme repository…');
    try {
      const result = await api('/api/themes', { method: 'POST', body: form });
      setFormStatus(result.message || 'Theme published successfully.', 'success');
      showToast(result.message || 'Theme published successfully.', 'success');
      resetForm();
      await loadThemes();
    } catch (error) {
      setFormStatus(error.message, 'error');
      showToast(error.message, 'error');
    } finally {
      saveButton.disabled = false;
      saveButton.innerHTML = editingId ? 'Save changes <span>→</span>' : 'Publish theme <span>→</span>';
    }
  });

  $('#refresh-button').addEventListener('click', async () => {
    try {
      if (activeWorkspace === 'apps') { await loadApps(); showToast('App submissions refreshed.', 'success'); }
      else { await loadThemes(); showToast('Theme catalogue refreshed.', 'success'); }
    } catch (error) { showToast(error.message, 'error'); }
  });

  $('#logout-button').addEventListener('click', () => {
    sessionToken = null;
    currentThemes = [];
    appRows = [];
    setWorkspace('themes', false);
    resetForm();
    showLogin();
  });

  $('#cancel-delete').addEventListener('click', () => {
    pendingDeleteId = null;
    if (deleteDialog.open) deleteDialog.close();
  });
  confirmDelete.addEventListener('click', performDelete);
  deleteDialog.addEventListener('click', event => {
    if (event.target === deleteDialog) {
      pendingDeleteId = null;
      deleteDialog.close();
    }
  });

  window.addEventListener('beforeunload', () => {
    sessionToken = null;
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  });

  // DNS Browser Apps moderation uses the same Worker-issued admin session as Theme Studio.
  let activeWorkspace = 'themes';
  let appRows = [];
  const appsWorkspace = $('#apps-workspace');
  const themeWorkspace = $('#theme-workspace');
  const appsList = $('#apps-review-list');
  const appsFilter = $('#apps-status-filter');
  const appsCount = $('#apps-review-count');
  const appsUpdated = $('#apps-review-updated');

  function setWorkspace(name, load = true) {
    activeWorkspace = name === 'apps' ? 'apps' : 'themes';
    const isApps = activeWorkspace === 'apps';
    themeWorkspace.hidden = isApps;
    appsWorkspace.hidden = !isApps;
    $('#workspace-themes-button').classList.toggle('active', !isApps);
    $('#workspace-apps-button').classList.toggle('active', isApps);
    $('#workspace-themes-button').setAttribute('aria-selected', String(!isApps));
    $('#workspace-apps-button').setAttribute('aria-selected', String(isApps));
    if (load) {
      if (isApps) loadApps().catch(error => showToast(error.message, 'error'));
      else loadThemes().catch(error => showToast(error.message, 'error'));
    }
  }

  function appBytes(value) {
    const bytes = Number(value) || 0;
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function appDate(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : 'Unknown';
  }

  function renderApps() {
    appsList.replaceChildren();
    appsCount.textContent = appRows.length + (appRows.length === 1 ? ' submission' : ' submissions');
    if (!appRows.length) {
      const empty = document.createElement('div');
      empty.className = 'app-review-empty';
      const strong = document.createElement('strong');
      strong.textContent = appsFilter.value === 'pending' ? 'Nothing waiting for review' : 'No apps in this category';
      const copy = document.createElement('span');
      copy.textContent = appsFilter.value === 'pending'
        ? 'New .mvxp submissions will appear here after developers upload them.'
        : 'There are no app submissions with this status yet.';
      empty.append(strong, copy);
      appsList.append(empty);
      return;
    }

    for (const app of appRows) {
      const card = document.createElement('article');
      card.className = 'app-review-card';
      const top = document.createElement('div');
      top.className = 'app-review-top';
      const titleWrap = document.createElement('div');
      titleWrap.className = 'app-review-title';
      const title = document.createElement('h3');
      title.textContent = String(app.name || 'Unnamed app');
      const version = document.createElement('span');
      version.className = 'app-review-version';
      version.textContent = 'Version ' + String(app.version || 'unknown');
      titleWrap.append(title, version);
      const status = document.createElement('span');
      status.className = 'app-review-status ' + String(app.status || 'pending');
      status.textContent = String(app.status || 'pending');
      top.append(titleWrap, status);

      const description = document.createElement('p');
      description.className = 'app-review-description';
      description.textContent = String(app.description || 'No description supplied.');

      const meta = document.createElement('dl');
      meta.className = 'app-review-meta';
      const metaItems = [
        ['Developer', app.author_name || 'Miveyo user'],
        ['Package size', appBytes(app.package_size)],
        ['Submitted', appDate(app.created_at)],
        ['Submission ID', app.id]
      ];
      for (const [label, value] of metaItems) {
        const cell = document.createElement('div');
        const dt = document.createElement('dt'); dt.textContent = label;
        const dd = document.createElement('dd'); dd.textContent = String(value);
        cell.append(dt, dd); meta.append(cell);
      }

      const actions = document.createElement('div');
      actions.className = 'app-review-actions';
      const download = document.createElement('button');
      download.type = 'button';
      download.textContent = '↓ Download .mvxp';
      download.addEventListener('click', () => downloadAppPackage(app, download));
      actions.append(download);

      if (app.status === 'pending') {
        const approve = document.createElement('button');
        approve.type = 'button'; approve.className = 'approve-app'; approve.textContent = '✓ Approve & publish';
        approve.addEventListener('click', () => changeAppStatus(app, 'published', approve));
        const reject = document.createElement('button');
        reject.type = 'button'; reject.className = 'reject-app'; reject.textContent = '✕ Reject';
        reject.addEventListener('click', () => changeAppStatus(app, 'rejected', reject));
        actions.append(approve, reject);
      } else if (app.status === 'published') {
        const remove = document.createElement('button');
        remove.type = 'button'; remove.className = 'remove-app'; remove.textContent = 'Remove published app';
        remove.addEventListener('click', () => removePublishedApp(app, remove));
        actions.append(remove);
      }

      const screenshotEditor = document.createElement('details');
      screenshotEditor.className = 'app-screenshot-editor';
      const screenshotSummary = document.createElement('summary');
      screenshotSummary.textContent = '＋ Store screenshots';
      const screenshotHelp = document.createElement('p');
      screenshotHelp.textContent = 'Upload up to 6 PNG, JPEG or WebP preview images (8 MB each). They are saved as files in the website repository, not Supabase.';
      const screenshotInput = document.createElement('input');
      screenshotInput.type = 'file'; screenshotInput.accept = 'image/png,image/jpeg,image/webp'; screenshotInput.multiple = true;
      screenshotInput.setAttribute('aria-label', 'Choose app store screenshots');
      const replaceLabel = document.createElement('label');
      replaceLabel.className = 'app-screenshot-replace';
      const replaceInput = document.createElement('input'); replaceInput.type = 'checkbox';
      replaceLabel.append(replaceInput, document.createTextNode(' Replace existing screenshots'));
      const screenshotStatus = document.createElement('small');
      screenshotStatus.className = 'app-screenshot-status';
      screenshotStatus.textContent = 'Screenshots appear on this app’s public detail page.';
      const screenshotUpload = document.createElement('button');
      screenshotUpload.type = 'button'; screenshotUpload.textContent = 'Save screenshots to website';
      screenshotUpload.addEventListener('click', () => saveAppScreenshots(app, screenshotInput, replaceInput, screenshotUpload, screenshotStatus));
      screenshotEditor.append(screenshotSummary, screenshotHelp, screenshotInput, replaceLabel, screenshotUpload, screenshotStatus);
      card.append(top, description, meta, actions, screenshotEditor);
      appsList.append(card);
    }
  }

  async function loadApps() {
    if (!sessionToken) throw new Error('Your admin session expired. Sign in again.');
    appsList.innerHTML = '<div class="list-loading">Loading app submissions…</div>';
    const status = encodeURIComponent(appsFilter.value || 'pending');
    const data = await api('/api/apps?status=' + status, { method: 'GET', cache: 'no-store' });
    appRows = Array.isArray(data.apps) ? data.apps : [];
    renderApps();
    appsUpdated.textContent = 'Updated ' + new Date().toLocaleTimeString();
  }

  async function saveAppScreenshots(app, input, replaceInput, button, status) {
    if (!sessionToken) { showToast('Your admin session expired. Sign in again.', 'error'); return; }
    const files = Array.from(input.files || []);
    if (!files.length) { status.textContent = 'Choose one or more screenshots first.'; return; }
    if (files.length > 6) { status.textContent = 'Choose no more than 6 screenshots at once.'; return; }
    const form = new FormData();
    files.forEach(file => form.append('screenshots', file, file.name));
    form.set('replaceExisting', String(!!replaceInput.checked));
    button.disabled = true; button.textContent = 'Uploading to website…';
    status.textContent = 'Uploading images and saving their website paths…';
    try {
      const result = await api('/api/apps/' + encodeURIComponent(app.id) + '/details', { method: 'PUT', body: form });
      status.textContent = result.message || 'Screenshots saved to the website.';
      showToast(result.message || 'Screenshots saved to the website.', 'success');
      input.value = '';
      replaceInput.checked = false;
    } catch (error) {
      status.textContent = error.message;
      showToast(error.message, 'error');
    } finally {
      button.disabled = false; button.textContent = 'Save screenshots to website';
    }
  }

  async function downloadAppPackage(app, button) {
    if (!sessionToken) { showToast('Your admin session expired. Sign in again.', 'error'); return; }
    const original = button.textContent;
    button.disabled = true; button.textContent = 'Preparing download…';
    try {
      const headers = new Headers({ Authorization: 'Bearer ' + sessionToken });
      const response = await fetch(API_BASE + '/api/apps/' + encodeURIComponent(app.id) + '/download', {
        method: 'GET', headers, cache: 'no-store'
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Package download failed (' + response.status + ').');
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = String(app.name || 'dns-browser-app').replace(/[^a-z0-9_-]+/gi, '-') + '.mvxp';
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      button.textContent = 'Downloaded · download again';
      showToast('Package downloaded. Install and test it in a separate DNS Browser profile before publishing.', 'success');
    } catch (error) {
      button.textContent = original;
      showToast(error.message, 'error');
    } finally { button.disabled = false; }
  }

  async function removePublishedApp(app, button) {
    const confirmed = window.confirm(`Permanently remove “${app.name}” from the public store? This also deletes its uploaded .mvxp package, screenshots, details and download counter. This cannot be undone.`);
    if (!confirmed) return;
    const original = button.textContent;
    button.disabled = true; button.textContent = 'Removing…';
    try {
      const result = await api('/api/apps/' + encodeURIComponent(app.id), { method: 'DELETE' });
      showToast(result.message || 'Published app removed.', 'success');
      await loadApps();
    } catch (error) {
      button.disabled = false; button.textContent = original;
      showToast(error.message, 'error');
    }
  }

  async function changeAppStatus(app, status, button) {
    const prompt = status === 'published'
      ? 'Publish "' + app.name + '" to the public Apps marketplace?'
      : 'Reject "' + app.name + '"? It will remain hidden from the public marketplace.';
    if (!window.confirm(prompt)) return;
    const original = button.textContent;
    button.disabled = true; button.textContent = status === 'published' ? 'Publishing…' : 'Rejecting…';
    try {
      await api('/api/apps/' + encodeURIComponent(app.id) + '/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      showToast('App ' + (status === 'published' ? 'approved and published.' : 'rejected.'), 'success');
      await loadApps();
    } catch (error) {
      button.disabled = false; button.textContent = original;
      showToast(error.message, 'error');
    }
  }

  $('#workspace-themes-button').addEventListener('click', () => setWorkspace('themes'));
  $('#workspace-apps-button').addEventListener('click', () => setWorkspace('apps'));
  appsFilter.addEventListener('change', () => loadApps().catch(error => showToast(error.message, 'error')));
})();
