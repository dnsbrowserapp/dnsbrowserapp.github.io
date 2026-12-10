import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

(() => {
  'use strict';

  const CONFIG = window.MIVEYO_THEME_STUDIO_CONFIG || {};
  const SUPABASE_URL = CONFIG.supabaseUrl || 'https://drgxwhrlwicukoekxuvp.supabase.co';
  const SUPABASE_KEY = CONFIG.publishableKey || 'sb_publishable_hVGIw1Uzndi8W5ASBY735Q_kac8mpyp';
  const OAUTH_CLIENT_ID = CONFIG.oauthClientId || '';
  const OAUTH_REDIRECT_URI = CONFIG.redirectUri || 'https://dnsbrowserapp.github.io/oauth/callback.html';
  const OAUTH_SCOPE = CONFIG.scopes || 'email profile';
  const BUCKET = 'browser-theme-assets';
  const DRAFT_KEY = 'dnsbrowser.theme-studio.draft.v1';
  const FAVORITES_KEY = 'dnsbrowser.theme-studio.favorites.v1';
  const WALLPAPER_DB = 'dnsbrowser-theme-studio-drafts';
  const WALLPAPER_STORE = 'drafts';
  const PAGE_SIZE = 30;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { flowType: 'pkce', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }
  });

  // Main controls stay compact. Advanced roles preserve the complete
  // 43-colour native BrowserThemeManager palette and remain available on demand.
  const ROLE_FIELDS = [
    ['window', 'Browser window'],
    ['tabBar', 'Tab bar / sidebar'],
    ['toolbar', 'WebUI toolbar'],
    ['toolbarText', 'Toolbar text and icons'],
    ['toolbarHover', 'Toolbar button hover'],
    ['toolbarPressed', 'Toolbar button pressed'],
    ['tab', 'Normal tab'],
    ['tabHover', 'Tab hover'],
    ['tabActive', 'Active tab'],
    ['tabText', 'Normal tab text'],
    ['selectedText', 'Text on active tab'],
    ['addressBar', 'Address bar'],
    ['addressBarBorder', 'Address bar outline'],
    ['accent', 'Accent colour'],
    ['text', 'Main text'],
    ['mutedText', 'Muted text'],
    ['border', 'Borders'],
    ['surface', 'Cards and panels']
  ];

  const ADVANCED_ROLE_FIELDS = [
    ['surfaceAlt', 'Alternate surface'],
    ['elevatedSurface', 'Elevated surface'],
    ['inputBack', 'Input background'],
    ['hover', 'General hover'],
    ['pressed', 'General pressed'],
    ['selected', 'Selected controls'],
    ['dangerHover', 'Danger hover'],
    ['dangerText', 'Danger text'],
    ['panelSurface', 'Panel surface'],
    ['panelOutline', 'Panel outline'],
    ['buttonSurface', 'Button surface'],
    ['buttonHover', 'Button hover'],
    ['buttonPressed', 'Button pressed'],
    ['navigationSelected', 'Selected navigation'],
    ['shellSurface', 'Browser app-rail surface'],
    ['tabPressed', 'Pressed tab'],
    ['tabActiveIcon', 'Active tab icon'],
    ['settingsBackground', 'Settings background'],
    ['settingsSidebar', 'Settings sidebar'],
    ['settingsNavHover', 'Settings navigation hover'],
    ['settingsNavPressed', 'Settings navigation pressed'],
    ['settingsPanel', 'Settings panel'],
    ['settingsCard', 'Settings card'],
    ['settingsPreview', 'Settings preview surface']
  ];

  const ALL_ROLE_FIELDS = ROLE_FIELDS.concat(ADVANCED_ROLE_FIELDS);

  const DEFAULT_THEME = {
    schemaVersion: 2,
    colors: {
      light: {
        window: '#FFFFFF', tabBar: '#F8F9FA', toolbar: '#FFFFFF', toolbarText: '#404040',
        toolbarHover: '#D3D3D3', toolbarPressed: '#E0E0E0', tab: '#F5F5F5', tabHover: '#E5E7EB',
        tabActive: '#E0E0E0', tabText: '#4B5563', selectedText: '#FFFFFF', addressBar: '#FFFFFF',
        addressBarBorder: '#E2E2E2', accent: '#00BFFF', text: '#000000', mutedText: '#696969',
        border: '#808080', surface: '#FFFFFF', surfaceAlt: '#F5F5F5', elevatedSurface: '#FFFFFF',
        inputBack: '#FFFFFF', hover: '#D3D3D3', pressed: '#E0E0E0', selected: '#00BFFF',
        dangerHover: '#FF0000', dangerText: '#FFFFFF', panelSurface: '#F0F0F0', panelOutline: '#808080',
        buttonSurface: '#FFFFFF', buttonHover: '#FFFFFF', buttonPressed: '#F5F5F5',
        navigationSelected: '#DCDCDC', shellSurface: '#FFFFFF', tabPressed: '#D1D5DB',
        tabActiveIcon: '#4B5563', settingsBackground: '#F5F5F5', settingsSidebar: '#EEEEEE',
        settingsNavHover: '#DCDCDC', settingsNavPressed: '#F5F5F5', settingsPanel: '#F0F0F0',
        settingsCard: '#FFFFFF', settingsPreview: '#DCDCDC'
      },
      dark: {
        window: '#202020', tabBar: '#252525', toolbar: '#252525', toolbarText: '#E1E1E1',
        toolbarHover: '#383838', toolbarPressed: '#454545', tab: '#2B2B2B', tabHover: '#3A3A3A',
        tabActive: '#404040', tabText: '#C8C8C8', selectedText: '#FFFFFF', addressBar: '#303136',
        addressBarBorder: '#48494F', accent: '#00BFFF', text: '#EBEBEB', mutedText: '#A5A5A5',
        border: '#505050', surface: '#303030', surfaceAlt: '#282828', elevatedSurface: '#303030',
        inputBack: '#2B2B2B', hover: '#383838', pressed: '#454545', selected: '#00BFFF',
        dangerHover: '#5B2525', dangerText: '#FFFFFF', panelSurface: '#303030', panelOutline: '#505050',
        buttonSurface: '#2D2D2D', buttonHover: '#3A3A3A', buttonPressed: '#454545',
        navigationSelected: '#3B3B3B', shellSurface: '#202020', tabPressed: '#454545',
        tabActiveIcon: '#F2F2F2', settingsBackground: '#242424', settingsSidebar: '#2E2E2E',
        settingsNavHover: '#373737', settingsNavPressed: '#454545', settingsPanel: '#303030',
        settingsCard: '#282828', settingsPreview: '#3A3A3A'
      }
    },
    newTab: {
      mode: 'color',
      color: '#F5F5F5',
      colors: { light: '#F5F5F5', dark: '#242424' }
    }
  };

  const state = {
    user: null,
    profile: null,
    editingMode: 'light',
    previewMode: 'light',
    previewView: 'newtab',
    backgroundMode: 'color',
    wallpaperFile: null,
    wallpaperObjectUrl: '',
    currentExploreFilter: 'latest',
    exploreRows: [],
    exploreOffset: 0,
    exploreHasMore: false,
    exploreMine: false,
    savedIds: new Set(readFavorites()),
    reportThemeId: null,
    pendingApplyId: null,
    pendingApplyRow: null,
    authReady: false,
    activeThemeType: 'explore',
    authInitialization: null
  };

  let themeData = clone(DEFAULT_THEME);
  const supabaseProfileFields = 'id, display_name, username, avatar_url, updated_at';

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function readFavorites() {
    try {
      const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      return Array.isArray(value) ? value.filter(x => typeof x === 'string') : [];
    } catch (_) { return []; }
  }

  function saveFavorites() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.savedIds])); } catch (_) { }
  }

  function openWallpaperDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('This browser does not support local wallpaper drafts.')); return; }
      const request = indexedDB.open(WALLPAPER_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(WALLPAPER_STORE)) {
          request.result.createObjectStore(WALLPAPER_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open the local wallpaper draft store.'));
    });
  }

  async function persistWallpaperDraft(file) {
    const db = await openWallpaperDatabase();
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(WALLPAPER_STORE, 'readwrite');
        const store = transaction.objectStore(WALLPAPER_STORE);
        if (file) store.put({ blob: file.slice(0, file.size, file.type), name: file.name, type: file.type }, 'wallpaper');
        else store.delete('wallpaper');
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Could not save the local wallpaper draft.'));
        transaction.onabort = () => reject(transaction.error || new Error('The local wallpaper draft was cancelled.'));
      });
    } finally { db.close(); }
  }

  async function restoreWallpaperDraft() {
    if (themeData.newTab.mode !== 'image') return;
    const db = await openWallpaperDatabase();
    try {
      const saved = await new Promise((resolve, reject) => {
        const request = db.transaction(WALLPAPER_STORE, 'readonly').objectStore(WALLPAPER_STORE).get('wallpaper');
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('Could not restore the wallpaper draft.'));
      });
      if (!saved?.blob) return;
      const file = new File([saved.blob], saved.name || 'theme-wallpaper', { type: saved.type || saved.blob.type || 'image/png' });
      await validateWallpaper(file);
      setWallpaperFile(file);
    } finally { db.close(); }
  }

  function toast(message, type = 'info') {
    let node = $('.studio-toast');
    if (!node) {
      node = document.createElement('div');
      node.className = 'studio-toast';
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.dataset.type = type;
    node.classList.add('show');
    clearTimeout(node._timer);
    node._timer = setTimeout(() => node.classList.remove('show'), 5200);
  }

  function validHex(value) {
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  }

  function validThemeData(value) {
    if (!value || typeof value !== 'object' || !value.colors || !value.newTab) return false;
    for (const mode of ['light', 'dark']) {
      const palette = value.colors[mode];
      if (!palette || typeof palette !== 'object') return false;
      if (!ROLE_FIELDS.every(([key]) => validHex(palette[key]))) return false;
      if (ADVANCED_ROLE_FIELDS.some(([key]) => palette[key] !== undefined && !validHex(palette[key]))) return false;
    }
    if (!['color', 'image'].includes(value.newTab.mode) || !validHex(value.newTab.color)) return false;
    if (value.newTab.colors !== undefined) {
      if (!value.newTab.colors || typeof value.newTab.colors !== 'object' ||
          !validHex(value.newTab.colors.light) || !validHex(value.newTab.colors.dark)) return false;
    }
    return true;
  }

  // v1 community themes had 18 editable roles and one New Tab colour. Fill the
  // added native roles from their closest v1 equivalents so old posts still load.
  function normalizeThemeData(value) {
    if (!validThemeData(value)) throw new Error('This is not a valid DNS Browser theme document.');
    const copy = clone(value);
    const legacyMap = {
      surfaceAlt: 'surface', elevatedSurface: 'surface', inputBack: 'addressBar',
      hover: 'tabHover', pressed: 'tabActive', selected: 'tabActive',
      dangerHover: 'tabActive', dangerText: 'selectedText', panelSurface: 'surface',
      panelOutline: 'border', buttonSurface: 'surface', buttonHover: 'toolbarHover',
      buttonPressed: 'toolbarPressed', navigationSelected: 'tabActive', shellSurface: 'tabBar',
      tabPressed: 'tabActive', tabActiveIcon: 'accent', settingsBackground: 'window',
      settingsSidebar: 'tabBar', settingsNavHover: 'tabHover', settingsNavPressed: 'tabActive',
      settingsPanel: 'surface', settingsCard: 'surface', settingsPreview: 'surfaceAlt'
    };
    for (const mode of ['light', 'dark']) {
      const palette = copy.colors[mode];
      for (const [key, fallbackKey] of Object.entries(legacyMap)) {
        if (!validHex(palette[key])) palette[key] = validHex(palette[fallbackKey]) ? palette[fallbackKey] : palette.surface;
      }
    }
    const newTab = copy.newTab;
    if (!newTab.colors || typeof newTab.colors !== 'object') {
      newTab.colors = { light: newTab.color, dark: newTab.color };
    } else {
      if (!validHex(newTab.colors.light)) newTab.colors.light = newTab.color;
      if (!validHex(newTab.colors.dark)) newTab.colors.dark = newTab.color;
    }
    newTab.color = newTab.colors.light;
    copy.schemaVersion = 2;
    return copy;
  }

  function getNewTabColor(mode) {
    const colors = themeData.newTab?.colors;
    return validHex(colors?.[mode]) ? colors[mode] : themeData.newTab.color;
  }

  function themeSnapshot() {
    return normalizeThemeData(themeData);
  }

  function updateDraftStorage() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        title: $('#studio-title').value.trim().slice(0, 48),
        description: $('#studio-description').value.trim().slice(0, 500),
        theme_data: themeSnapshot()
      }));
    } catch (_) { }
  }

  function restoreDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (!draft || !validThemeData(draft.theme_data)) return;
      themeData = normalizeThemeData(draft.theme_data);
      if (typeof draft.title === 'string') $('#studio-title').value = draft.title.slice(0, 48);
      if (typeof draft.description === 'string') $('#studio-description').value = draft.description.slice(0, 500);
      state.backgroundMode = themeData.newTab.mode;
    } catch (_) { }
  }

  function renderColorFieldCollection(hostSelector, fields) {
    const host = $(hostSelector);
    if (!host) return;
    host.replaceChildren();
    for (const [key, label] of fields) {
      const wrapper = document.createElement('div');
      wrapper.className = 'studio-color-field';
      const id = `studio-color-${key}`;
      const fieldLabel = document.createElement('label');
      fieldLabel.htmlFor = id;
      fieldLabel.textContent = label;
      const pickerWrap = document.createElement('div');
      pickerWrap.className = 'studio-color-picker';
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.id = id;
      picker.dataset.colorRole = key;
      picker.value = themeData.colors[state.editingMode][key];
      const value = document.createElement('code');
      value.id = `${id}-value`;
      value.textContent = picker.value.toUpperCase();
      picker.addEventListener('input', () => {
        themeData.colors[state.editingMode][key] = picker.value.toUpperCase();
        value.textContent = picker.value.toUpperCase();
        updatePreview();
        updateDraftStorage();
      });
      pickerWrap.append(picker, value);
      wrapper.append(fieldLabel, pickerWrap);
      host.appendChild(wrapper);
    }
  }

  function renderColorFields() {
    renderColorFieldCollection('#studio-color-grid', ROLE_FIELDS);
  }

  function renderAdvancedColorFields() {
    renderColorFieldCollection('#studio-advanced-color-grid', ADVANCED_ROLE_FIELDS);
  }

  function setEditingMode(mode) {
    if (!['light', 'dark'].includes(mode)) return;
    state.editingMode = mode;
    $$('[data-edit-mode]').forEach(button => {
      const active = button.dataset.editMode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderColorFields();
    renderAdvancedColorFields();
    updatePreview();
  }

  function setPreviewMode(mode) {
    if (!['light', 'dark'].includes(mode)) return;
    state.previewMode = mode;
    $$('[data-preview-mode]').forEach(button => {
      const active = button.dataset.previewMode === mode;
      button.classList.toggle('active', active);
      if (button.tagName === 'BUTTON') button.setAttribute('aria-pressed', String(active));
    });
    updatePreview();
  }

  function setBackgroundMode(mode) {
    if (!['color', 'image'].includes(mode)) return;
    state.backgroundMode = mode;
    themeData.newTab.mode = mode;
    $$('[data-background-mode]').forEach(button => {
      const active = button.dataset.backgroundMode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('#studio-wallpaper-color-wrap').hidden = mode !== 'color';
    $('#studio-wallpaper-image-wrap').hidden = mode !== 'image';
    updatePreview();
    updateDraftStorage();
  }

  function setPreviewView(view) {
    if (!['settings', 'newtab'].includes(view)) return;
    state.previewView = view;
    $$('[data-preview-view]').forEach(button => {
      const active = button.dataset.previewView === view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const settingsSidebar = $('.preview-settings-sidebar');
    const settingsView = $('#preview-settings-view');
    const newTabView = $('#preview-newtab-view');
    if (settingsSidebar) settingsSidebar.hidden = view !== 'settings';
    if (settingsView) settingsView.hidden = view !== 'settings';
    if (newTabView) newTabView.hidden = view !== 'newtab';
    const addressText = $('#studio-preview-address-text');
    if (addressText) addressText.textContent = view === 'settings' ? 'dns://settings' : 'dns://newtab';
  }

  function updatePreview() {
    const preview = $('#studio-browser-preview');
    if (!preview) return;
    const palette = themeData.colors[state.previewMode];
    const newTabColor = getNewTabColor(state.previewMode);
    const css = {
      '--preview-window': palette.window,
      '--preview-tabbar': palette.tabBar,
      '--preview-toolbar': palette.toolbar,
      '--preview-tab': palette.tab,
      '--preview-tab-hover': palette.tabHover,
      '--preview-active-tab': palette.tabActive,
      '--preview-tab-text': palette.tabText,
      '--preview-toolbar-text': palette.toolbarText,
      '--preview-toolbar-hover': palette.toolbarHover,
      '--preview-toolbar-pressed': palette.toolbarPressed,
      '--preview-address': palette.addressBar,
      '--preview-address-border': palette.addressBarBorder,
      '--preview-accent': palette.accent,
      '--preview-text': palette.text,
      '--preview-muted': palette.mutedText,
      '--preview-border': palette.border,
      '--preview-surface': palette.surface,
      '--preview-selected-text': palette.selectedText,
      '--preview-shell-surface': palette.shellSurface,
      '--preview-input': palette.inputBack,
      '--preview-settings-bg': palette.settingsBackground,
      '--preview-settings-sidebar': palette.settingsSidebar,
      '--preview-settings-nav-hover': palette.settingsNavHover,
      '--preview-settings-nav-pressed': palette.settingsNavPressed,
      '--preview-settings-panel': palette.settingsPanel,
      '--preview-settings-card': palette.settingsCard,
      '--preview-settings-preview': palette.settingsPreview,
      '--preview-newtab': newTabColor
    };
    Object.entries(css).forEach(([key, value]) => preview.style.setProperty(key, value));
    preview.dataset.previewMode = state.previewMode;

    const page = $('#studio-preview-page');
    if (page) {
      if (state.backgroundMode === 'image' && state.wallpaperObjectUrl) {
        page.style.backgroundImage = `linear-gradient(0deg, #07111a26, #07111a26), url("${state.wallpaperObjectUrl}")`;
        page.style.backgroundSize = 'cover';
        page.style.backgroundPosition = 'center';
      } else {
        page.style.backgroundImage = 'none';
        page.style.backgroundColor = newTabColor;
      }
    }

    const colorPicker = $('#studio-newtab-color');
    const editingNewTabColor = getNewTabColor(state.editingMode);
    if (colorPicker && colorPicker.value !== editingNewTabColor) colorPicker.value = editingNewTabColor;
    const colorValue = $('#studio-newtab-color-value');
    if (colorValue) colorValue.textContent = editingNewTabColor.toUpperCase();
    setPreviewView(state.previewView);
  }

  function readCurrentThemeData() {
    return themeSnapshot();
  }

  function setWallpaperFile(file) {
    if (state.wallpaperObjectUrl) URL.revokeObjectURL(state.wallpaperObjectUrl);
    state.wallpaperFile = file || null;
    state.wallpaperObjectUrl = file ? URL.createObjectURL(file) : '';
    persistWallpaperDraft(state.wallpaperFile).catch(error => {
      console.warn('[Theme Studio] Could not persist the local wallpaper draft:', error);
    });
    const preview = $('#studio-upload-preview');
    if (!file) {
      preview.hidden = true;
      $('#studio-wallpaper-file').value = '';
      $('#studio-upload-preview-image').removeAttribute('src');
      $('#studio-upload-preview-name').textContent = '';
    } else {
      preview.hidden = false;
      $('#studio-upload-preview-image').src = state.wallpaperObjectUrl;
      $('#studio-upload-preview-name').textContent = file.name;
    }
    updatePreview();
  }

  async function validateWallpaper(file) {
    if (!file) throw new Error('Choose a wallpaper image first.');
    if (!['image/png', 'image/jpeg'].includes(file.type)) throw new Error('Choose a PNG or JPEG wallpaper.');
    if (file.size < 1 || file.size > 12 * 1024 * 1024) throw new Error('Wallpaper must be no larger than 12 MB.');
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isPng = file.type === 'image/png' && bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    const isJpeg = file.type === 'image/jpeg' && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) throw new Error('The image content does not match its PNG/JPEG file type.');
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      try {
        const pixels = bitmap.width * bitmap.height;
        if (bitmap.width < 640 || bitmap.height < 360 || pixels > 60000000) {
          throw new Error('Wallpaper must be at least 640 × 360 and no more than 60 megapixels.');
        }
      } finally { bitmap.close(); }
    }
  }

  function hexDigest(buffer) {
    return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');
  }

  function bytesToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
    }
    return btoa(binary);
  }

  function base64ToBytes(value) {
    if (typeof value !== 'string' || value.length > 17 * 1024 * 1024) throw new Error('The embedded wallpaper data is too large.');
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function buildExportPayload(data, title, description, wallpaperFile = null) {
    const payload = {
      schemaVersion: 1,
      title: String(title || '').slice(0, 48),
      description: String(description || '').slice(0, 500),
      theme_data: clone(data)
    };
    if (data.newTab.mode === 'image') {
      if (!wallpaperFile) throw new Error('This design uses an image wallpaper. Re-select that image before exporting.');
      payload.wallpaperAsset = {
        name: wallpaperFile.name || 'wallpaper',
        type: wallpaperFile.type,
        dataBase64: bytesToBase64(await wallpaperFile.arrayBuffer())
      };
    }
    return payload;
  }

  async function wallpaperHash(file) {
    return hexDigest(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  }

  function activateThemeType(type) {
    if (!['explore', 'wallpaper', 'customize'].includes(type)) return;
    state.activeThemeType = type;
    $$('[data-theme-type]').forEach(button => {
      const active = button.dataset.themeType === type;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    $$('[data-theme-panel]').forEach(panel => {
      panel.hidden = panel.dataset.themePanel !== type;
    });
    if (type === 'customize') updatePreview();
    if (type === 'explore' && !state.exploreRows.length) fetchExplore(true);
  }

  async function requestThemeType(type) {
    if (type === 'customize') {
      if (!state.authReady && state.authInitialization) {
        try { await state.authInitialization; } catch (_) { }
      }
      if (!state.user) {
        sessionStorage.setItem('miveyo.theme.pending-action', 'customize');
        beginMiveyoOAuth();
        return;
      }
    }
    activateThemeType(type);
  }

  function setExploreTab() {
    activateThemeType('explore');
  }

  function getBridge() {
    const bridge = window.CefSharp || window.cefSharp;
    return bridge && typeof bridge.PostMessage === 'function' ? bridge : null;
  }

  async function customThemeMessage(row = null) {
    if (row) {
      const themeDataFromRow = normalizeThemeData(row.theme_data);
      let wallpaperUrl = '';
      if (row.wallpaper_path) {
        const pathPattern = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/wallpaper\.(png|jpg)$/i;
        if (!pathPattern.test(row.wallpaper_path)) throw new Error('The wallpaper storage path is not valid.');
        wallpaperUrl = supabase.storage.from(BUCKET).getPublicUrl(row.wallpaper_path).data.publicUrl;
      }
      return {
        type: 'dnsbrowser_apply_custom_theme',
        themeId: row.id,
        themeTitle: row.title,
        userId: row.user_id,
        theme: themeDataFromRow,
        wallpaperUrl,
        wallpaperSha256: row.wallpaper_sha256 || ''
      };
    }

    const data = readCurrentThemeData();
    if (!validThemeData(data)) throw new Error('The custom theme data is incomplete.');
    let wallpaperBase64 = '';
    let wallpaperContentType = '';
    if (data.newTab.mode === 'image') {
      await validateWallpaper(state.wallpaperFile);
      wallpaperBase64 = bytesToBase64(await state.wallpaperFile.arrayBuffer());
      wallpaperContentType = state.wallpaperFile.type;
    }
    return {
      type: 'dnsbrowser_apply_custom_theme',
      themeId: crypto.randomUUID(),
      themeTitle: $('#studio-title').value.trim() || 'My custom theme',
      userId: '',
      theme: data,
      wallpaperUrl: '',
      wallpaperSha256: '',
      wallpaperBase64,
      wallpaperContentType
    };
  }

  async function applyTheme(row = null) {
    const bridge = getBridge();
    if (!bridge) {
      toast('Open this page in DNS Browser 3.0 to apply the design. You can still edit and publish it here.', 'error');
      return;
    }
    try {
      const message = await customThemeMessage(row);
      state.pendingApplyId = message.themeId;
      state.pendingApplyRow = row;
      bridge.PostMessage(message);
      toast('Sending your custom theme to DNS Browser…');
    } catch (error) {
      toast(error.message || 'Could not apply this theme.', 'error');
    }
  }

  function decodeBase64Bytes(value) {
    const binary = atob(String(value || ''));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  async function importCurrentBrowserTheme(result) {
    if (!result || !result.success || !validThemeData(result.theme)) {
      throw new Error(result?.message || 'DNS Browser could not export its current theme.');
    }

    let importedWallpaper = null;
    if (result.wallpaperBase64) {
      const mime = result.wallpaperContentType;
      if (!['image/png', 'image/jpeg'].includes(mime)) throw new Error('DNS Browser returned an unsupported wallpaper format.');
      const bytes = decodeBase64Bytes(result.wallpaperBase64);
      importedWallpaper = new File([bytes], mime === 'image/png' ? 'browser-wallpaper.png' : 'browser-wallpaper.jpg', { type: mime });
      await validateWallpaper(importedWallpaper);
    }

    themeData = normalizeThemeData(result.theme);
    state.backgroundMode = importedWallpaper ? 'image' : 'color';
    themeData.newTab.mode = state.backgroundMode;
    $('#studio-title').value = String(result.title || 'Imported browser theme').slice(0, 48);
    $('#studio-description').value = 'Imported from DNS Browser.';
    updateDescriptionCount();
    setWallpaperFile(importedWallpaper);
    setBackgroundMode(state.backgroundMode);
    setEditingMode('light');
    setPreviewMode('light');
    renderColorFields();
    renderAdvancedColorFields();
    updatePreview();
    updateDraftStorage();
    toast('Current DNS Browser theme imported. You can edit it now.', 'success');
  }

  function importCurrentBrowserThemeFromNative() {
    const bridge = getBridge();
    if (!bridge) {
      toast('Open Theme Studio inside DNS Browser 3.0 to import the theme currently in use.', 'error');
      return;
    }
    try {
      bridge.PostMessage({ type: 'dnsbrowser_export_current_theme' });
      toast('Reading the current DNS Browser theme…');
    } catch (error) {
      toast(error.message || 'Could not contact DNS Browser.', 'error');
    }
  }

  function downloadJson(filename, payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function exportTheme() {
    try {
      const title = ($('#studio-title').value.trim() || 'custom-theme').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'custom-theme';
      const payload = await buildExportPayload(readCurrentThemeData(), $('#studio-title').value, $('#studio-description').value, state.wallpaperFile);
      downloadJson(`${title}.json`, payload);
      toast('Theme exported, including its wallpaper asset when one is selected.', 'success');
    } catch (error) { toast(error.message || 'Could not export this theme.', 'error'); }
  }

  async function importTheme(file) {
    if (!file) return;
    const raw = JSON.parse(await file.text());
    const importedTheme = raw.theme_data || raw;
    if (!validThemeData(importedTheme)) throw new Error('That JSON file is not a supported DNS Browser theme.');
    const normalizedImportedTheme = normalizeThemeData(importedTheme);
    let importedWallpaper = null;
    if (normalizedImportedTheme.newTab.mode === 'image') {
      if (!raw.wallpaperAsset?.dataBase64 || !['image/png', 'image/jpeg'].includes(raw.wallpaperAsset.type)) {
        throw new Error('This theme uses an image wallpaper, but its JSON file does not include the wallpaper asset.');
      }
      const bytes = base64ToBytes(raw.wallpaperAsset.dataBase64);
      importedWallpaper = new File([bytes], raw.wallpaperAsset.name || 'theme-wallpaper', { type: raw.wallpaperAsset.type });
      await validateWallpaper(importedWallpaper);
    }
    themeData = normalizedImportedTheme;
    if (typeof raw.title === 'string') $('#studio-title').value = raw.title.slice(0, 48);
    if (typeof raw.description === 'string') $('#studio-description').value = raw.description.slice(0, 500);
    setWallpaperFile(importedWallpaper);
    state.backgroundMode = themeData.newTab.mode;
    setBackgroundMode(state.backgroundMode);
    setEditingMode('light');
    setPreviewMode('light');
    renderColorFields();
    renderAdvancedColorFields();
    updateDescriptionCount();
    updatePreview();
    updateDraftStorage();
    toast('Theme imported with its wallpaper. Review it and save or publish when ready.', 'success');
  }

  function updateDescriptionCount() {
    $('#studio-description-count').textContent = String($('#studio-description').value.length);
  }

  function resetEditor() {
    if (!window.confirm('Reset the Theme Studio to its default colours? Your current published themes will not be changed.')) return;
    themeData = clone(DEFAULT_THEME);
    $('#studio-title').value = 'My custom theme';
    $('#studio-description').value = '';
    setWallpaperFile(null);
    state.backgroundMode = 'color';
    setBackgroundMode('color');
    setEditingMode('light');
    setPreviewMode('light');
    updateDescriptionCount();
    updatePreview();
    localStorage.removeItem(DRAFT_KEY);
    toast('The editor has been reset.');
  }

  function saveDraft() {
    updateDraftStorage();
    toast('Draft saved on this device. Drafts are not published to Explore.', 'success');
  }

  function beginMiveyoOAuth() {
    if (!OAUTH_CLIENT_ID || OAUTH_CLIENT_ID.includes('REPLACE_WITH')) {
      toast('Miveyo sign-in needs a separate Theme Studio OAuth client ID. Follow setup/README.md and add its ID to miveyo-oauth-config.js.', 'error');
      return;
    }
    if (!window.crypto?.subtle) {
      toast('Secure PKCE sign-in requires a modern browser with Web Crypto support.', 'error');
      return;
    }
    const random = size => {
      const bytes = crypto.getRandomValues(new Uint8Array(size));
      return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    };
    const verifier = random(48);
    const stateValue = random(32);
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(async digest => {
      if (state.wallpaperFile) await persistWallpaperDraft(state.wallpaperFile);
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      sessionStorage.setItem('miveyo.theme.oauth.verifier', verifier);
      sessionStorage.setItem('miveyo.theme.oauth.state', stateValue);
      const authorize = new URL(`${SUPABASE_URL}/auth/v1/oauth/authorize`);
      authorize.searchParams.set('response_type', 'code');
      authorize.searchParams.set('client_id', OAUTH_CLIENT_ID);
      authorize.searchParams.set('redirect_uri', OAUTH_REDIRECT_URI);
      authorize.searchParams.set('scope', OAUTH_SCOPE);
      authorize.searchParams.set('state', stateValue);
      authorize.searchParams.set('code_challenge', challenge);
      authorize.searchParams.set('code_challenge_method', 'S256');
      window.location.assign(authorize.toString());
    }).catch(error => toast(`Could not start Miveyo sign-in: ${error.message}`, 'error'));
  }

  async function loadProfile(user) {
    state.user = user || null;
    state.profile = null;
    if (user) {
      const { data, error } = await supabase.from('profiles')
        .select(supabaseProfileFields)
        .eq('id', user.id)
        .maybeSingle();
      if (error) console.warn('[Theme Studio] Miveyo profile lookup:', error.message);
      state.profile = data || null;
    }
    renderAccount();
  }

  function safeMiveyoAvatarUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.hostname !== 'drgxwhrlwicukoekxuvp.supabase.co' ||
          !url.pathname.startsWith('/storage/v1/object/public/avatars/') || url.search || url.hash || url.username || url.password) return '';
      return url.href;
    } catch (_) { return ''; }
  }

  function renderAccount() {
    const name = state.profile?.display_name || state.user?.user_metadata?.display_name || state.user?.email || 'Miveyo user';
    const username = state.profile?.username ? `@${state.profile.username}` : 'Miveyo account connected';
    $('#studio-account-name').textContent = state.user ? name : 'Not signed in';
    $('#studio-account-subtitle').textContent = state.user ? username : 'Connect your Miveyo Account to publish.';
    $('#miveyo-auth-button').textContent = state.user ? 'Sign out' : 'Sign in';
    const avatar = $('#studio-account-avatar');
    avatar.replaceChildren();
    const avatarUrl = safeMiveyoAvatarUrl(state.profile?.avatar_url);
    if (state.user && avatarUrl) {
      const img = document.createElement('img');
      img.src = avatarUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      avatar.appendChild(img);
    } else {
      avatar.textContent = state.user ? String(name).trim().charAt(0).toUpperCase() : 'M';
    }
  }

  async function ensureAccount() {
    if (state.user) return true;
    sessionStorage.setItem('miveyo.theme.pending-action', 'publish');
    toast('Sign in with your Miveyo Account to publish a community theme.', 'error');
    beginMiveyoOAuth();
    return false;
  }

  async function publishTheme() {
    if (!(await ensureAccount())) return;
    const title = $('#studio-title').value.trim();
    const description = $('#studio-description').value.trim();
    if (title.length < 2 || title.length > 48) { toast('Theme name must be between 2 and 48 characters.', 'error'); return; }
    if (description.length > 500) { toast('Description must be 500 characters or fewer.', 'error'); return; }
    const data = readCurrentThemeData();
    if (!validThemeData(data)) { toast('Some theme colours are missing or invalid.', 'error'); return; }
    if (data.newTab.mode === 'image') {
      try { await validateWallpaper(state.wallpaperFile); }
      catch (error) { toast(error.message, 'error'); return; }
    }

    const button = $('#studio-publish');
    button.disabled = true;
    button.textContent = 'Publishing…';
    let uploadedPath = '';
    let published = false;
    const id = crypto.randomUUID();
    try {
      let wallpaperSha256 = null;
      if (data.newTab.mode === 'image') {
        const extension = state.wallpaperFile.type === 'image/png' ? 'png' : 'jpg';
        uploadedPath = `${state.user.id}/${id}/wallpaper.${extension}`;
        wallpaperSha256 = await wallpaperHash(state.wallpaperFile);
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(uploadedPath, state.wallpaperFile, {
          cacheControl: '31536000', contentType: state.wallpaperFile.type, upsert: false
        });
        if (uploadError) throw uploadError;
      }

      const { data: row, error } = await supabase.from('browser_theme_community').insert({
        id,
        user_id: state.user.id,
        title,
        description,
        theme_data: data,
        wallpaper_path: uploadedPath || null,
        wallpaper_sha256: wallpaperSha256
      }).select('id,user_id,title,description,theme_data,wallpaper_path,wallpaper_sha256,author_name,author_avatar_url,apply_count,created_at,status').single();
      if (error) throw error;
      published = true;

      updateDraftStorage();
      toast('Your theme is live in Explore. Nice work.', 'success');
      await fetchExplore(true);
      setExploreTab();
      if (row) toast(`${row.title} was published to Explore.`, 'success');
    } catch (error) {
      if (uploadedPath && !published) {
        const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([uploadedPath]);
        if (cleanupError) console.warn('[Theme Studio] Orphaned upload cleanup failed:', cleanupError.message);
      }
      console.error('[Theme Studio] Publish failed:', error);
      toast(error.message || 'Could not publish this theme. Check the community SQL setup and try again.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = 'Publish';
    }
  }

  function getCommunityWallpaperUrl(row) {
    if (!row?.wallpaper_path) return '';
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/wallpaper\.(png|jpg)$/i.test(row.wallpaper_path)) return '';
    return supabase.storage.from(BUCKET).getPublicUrl(row.wallpaper_path).data.publicUrl || '';
  }

  function createPaletteArt(row) {
    const data = normalizeThemeData(row.theme_data);
    const light = data.colors.light;
    const art = document.createElement('div');
    art.className = 'explore-card-art' + (row.wallpaper_path ? ' has-wallpaper' : '');

    const paletteVars = {
      '--card-window': light.window,
      '--card-tabbar': light.tabBar,
      '--card-toolbar': light.toolbar,
      '--card-tab': light.tab,
      '--card-tab-text': light.tabText,
      '--card-tab-hover': light.tabHover,
      '--card-active': light.tabActive,
      '--card-address': light.addressBar,
      '--card-address-border': light.addressBarBorder,
      '--card-toolbar-text': light.toolbarText,
      '--card-accent': light.accent,
      '--card-border': light.border,
      '--card-surface': light.surface,
      '--card-text': light.text,
      '--card-muted': light.mutedText,
      '--card-shell': light.shellSurface,
      '--card-settings-bg': light.settingsBackground,
      '--card-settings-sidebar': light.settingsSidebar,
      '--card-settings-hover': light.settingsNavHover,
      '--card-settings-panel': light.settingsPanel,
      '--card-settings-card': light.settingsCard
    };
    Object.entries(paletteVars).forEach(([name, value]) => art.style.setProperty(name, value));

    // Small recreation of the actual DNS Browser chrome + Settings layout.
    // Community cards always preview the whole browser palette; wallpapers are
    // represented by a small badge and never cover the browser UI.
    const layout = document.createElement('div');
    layout.className = 'explore-art-layout';
    const mini = document.createElement('div');
    mini.className = 'explore-mini-browser' + (row.wallpaper_path ? ' has-wallpaper' : '');

    const rail = document.createElement('div');
    rail.className = 'explore-mini-app-rail';
    for (let index = 0; index < 5; index++) {
      const icon = document.createElement('i');
      icon.className = `explore-mini-app-icon icon-${index + 1}`;
      rail.appendChild(icon);
    }

    const shell = document.createElement('div');
    shell.className = 'explore-mini-shell';
    const chrome = document.createElement('div');
    chrome.className = 'explore-mini-chrome';
    const navigation = document.createElement('span');
    navigation.className = 'explore-mini-nav-icons';
    navigation.textContent = '‹  ›  ↻';
    const address = document.createElement('span');
    address.className = 'explore-mini-address';
    address.textContent = 'dns://settings';
    const actions = document.createElement('span');
    actions.className = 'explore-mini-chrome-actions';
    actions.textContent = '⋯';
    chrome.append(navigation, address, actions);

    const content = document.createElement('div');
    content.className = 'explore-mini-content';
    const sidebar = document.createElement('div');
    sidebar.className = 'explore-mini-settings-sidebar';
    const settingsTitle = document.createElement('b');
    settingsTitle.textContent = 'Settings';
    const search = document.createElement('i');
    search.className = 'explore-mini-settings-search';
    const navItems = document.createElement('div');
    navItems.className = 'explore-mini-settings-nav';
    for (let index = 0; index < 5; index++) {
      const item = document.createElement('i');
      if (index === 1) item.className = 'selected';
      navItems.appendChild(item);
    }
    sidebar.append(settingsTitle, search, navItems);

    const settings = document.createElement('div');
    settings.className = 'explore-mini-settings-main';
    const profile = document.createElement('div');
    profile.className = 'explore-mini-profile-card';
    const avatar = document.createElement('i');
    avatar.className = 'explore-mini-profile-avatar';
    const profileCopy = document.createElement('span');
    profileCopy.className = 'explore-mini-profile-copy';
    profileCopy.innerHTML = '<i></i><i></i>';
    const sync = document.createElement('i');
    sync.className = 'explore-mini-sync';
    profile.append(avatar, profileCopy, sync);

    const options = document.createElement('div');
    options.className = 'explore-mini-options-card';
    for (let index = 0; index < 5; index++) {
      options.appendChild(document.createElement('i'));
    }
    settings.append(profile, options);
    content.append(sidebar, settings);
    shell.append(chrome, content);
    mini.append(rail, shell);
    layout.appendChild(mini);

    const wallpaperUrl = getCommunityWallpaperUrl(row);
    if (wallpaperUrl) {
      const wallpaper = document.createElement('figure');
      wallpaper.className = 'explore-wallpaper-preview';
      const image = document.createElement('img');
      image.src = wallpaperUrl;
      image.alt = `${row.title || 'Community theme'} New Tab wallpaper`;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error', () => wallpaper.remove(), { once: true });
      const caption = document.createElement('figcaption');
      caption.textContent = 'New Tab';
      wallpaper.append(image, caption);
      layout.appendChild(wallpaper);
    }

    art.appendChild(layout);

    const label = document.createElement('span');
    label.className = 'explore-art-label';
    label.textContent = row.wallpaper_path ? 'BROWSER THEME + WALLPAPER' : 'BROWSER THEME';
    art.appendChild(label);
    return art;
  }

  function createPaletteSummary(row) {
    const summary = document.createElement('div');
    summary.className = 'explore-palette-summary';
    const roles = [
      ['window', 'Window'],
      ['tabBar', 'Tab bar'],
      ['toolbar', 'Toolbar'],
      ['tab', 'Tab'],
      ['tabActive', 'Active tab'],
      ['accent', 'Accent']
    ];

    for (const mode of ['light', 'dark']) {
      const palette = row.theme_data.colors[mode];
      const strip = document.createElement('div');
      strip.className = `explore-palette-strip ${mode}`;
      const label = document.createElement('span');
      label.className = 'explore-palette-mode';
      label.textContent = mode === 'light' ? 'L' : 'D';
      label.title = mode === 'light' ? 'Light palette' : 'Dark palette';
      strip.appendChild(label);

      roles.forEach(([key, roleName]) => {
        const swatch = document.createElement('span');
        swatch.className = 'explore-palette-swatch';
        swatch.style.backgroundColor = palette[key];
        swatch.title = `${mode === 'light' ? 'Light' : 'Dark'} · ${roleName}: ${palette[key].toUpperCase()}`;
        swatch.setAttribute('aria-label', swatch.title);
        strip.appendChild(swatch);
      });
      summary.appendChild(strip);
    }
    return summary;
  }

  function formatInstallCount(value) {
    const count = Math.max(0, Number(value) || 0);
    return `${new Intl.NumberFormat().format(count)} ${count === 1 ? 'install' : 'installs'}`;
  }

  function createExploreCard(row) {
    const card = document.createElement('article');
    card.className = 'explore-card';
    card.appendChild(createPaletteArt(row));

    const body = document.createElement('div');
    body.className = 'explore-card-body';
    const top = document.createElement('div');
    top.className = 'explore-card-top';
    const title = document.createElement('h3');
    title.textContent = row.title;
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'explore-save' + (state.savedIds.has(row.id) ? ' saved' : '');
    save.textContent = state.savedIds.has(row.id) ? '★' : '☆';
    save.title = state.savedIds.has(row.id) ? 'Remove from saved' : 'Save theme';
    save.setAttribute('aria-label', save.title);
    save.addEventListener('click', () => {
      if (state.savedIds.has(row.id)) state.savedIds.delete(row.id); else state.savedIds.add(row.id);
      saveFavorites();
      if (state.currentExploreFilter === 'saved') renderExplore(); else {
        save.classList.toggle('saved', state.savedIds.has(row.id));
        save.textContent = state.savedIds.has(row.id) ? '★' : '☆';
        save.title = state.savedIds.has(row.id) ? 'Remove from saved' : 'Save theme';
      }
    });
    top.append(title, save);
    const paletteSummary = createPaletteSummary(row);
    const description = document.createElement('p');
    description.textContent = row.description || 'A community-made DNS Browser theme.';
    const author = document.createElement('div');
    author.className = 'explore-author';
    const authorAvatarUrl = safeMiveyoAvatarUrl(row.author_avatar_url);
    if (authorAvatarUrl) {
      const avatar = document.createElement('img');
      avatar.src = authorAvatarUrl;
      avatar.alt = '';
      avatar.loading = 'lazy';
      avatar.referrerPolicy = 'no-referrer';
      author.appendChild(avatar);
    } else {
      const avatar = document.createElement('span');
      avatar.className = 'explore-author-avatar';
      avatar.textContent = (row.author_name || 'M').trim().charAt(0).toUpperCase();
      author.appendChild(avatar);
    }
    const authorName = document.createElement('span');
    authorName.textContent = `by ${row.author_name || 'Miveyo user'}`;
    author.appendChild(authorName);

    const stats = document.createElement('div');
    stats.className = 'explore-card-stats';
    const installs = document.createElement('span');
    installs.className = 'explore-install-count';
    installs.textContent = formatInstallCount(row.apply_count);
    installs.title = 'Successful installs by unique Miveyo accounts. Each account is counted once.';
    stats.appendChild(installs);

    const actions = document.createElement('div');
    actions.className = 'explore-card-actions';
    const apply = document.createElement('button');
    apply.type = 'button';
    apply.textContent = 'Apply theme';
    apply.addEventListener('click', () => applyTheme(row));
    const exportButton = document.createElement('button');
    exportButton.type = 'button';
    exportButton.textContent = 'Export';
    exportButton.addEventListener('click', async () => {
      try {
        let wallpaperFile = null;
        if (row.wallpaper_path) {
          const { data, error } = await supabase.storage.from(BUCKET).download(row.wallpaper_path);
          if (error) throw error;
          const extension = row.wallpaper_path.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
          wallpaperFile = new File([data], `wallpaper.${extension}`, { type: data.type || (extension === 'png' ? 'image/png' : 'image/jpeg') });
        }
        const payload = await buildExportPayload(normalizeThemeData(row.theme_data), row.title, row.description, wallpaperFile);
        downloadJson(`${safeFilename(row.title)}.json`, payload);
      } catch (error) { toast(error.message || 'Could not export this community theme.', 'error'); }
    });
    actions.append(apply, exportButton);

    if (state.user && state.user.id === row.user_id) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'explore-delete';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => deleteOwnTheme(row));
      actions.appendChild(remove);
    } else {
      const report = document.createElement('button');
      report.type = 'button';
      report.textContent = 'Report';
      report.addEventListener('click', () => openReportDialog(row.id));
      actions.appendChild(report);
    }

    body.append(top, paletteSummary, description, author, stats, actions);
    card.appendChild(body);
    return card;
  }

  function safeFilename(value) {
    return String(value || 'theme').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'theme';
  }

  function renderExplore() {
    const grid = $('#explore-grid');
    const empty = $('#explore-empty');
    if (!grid || !empty) return;
    const query = $('#explore-search').value.trim().toLowerCase();
    let rows = state.exploreRows.filter(row => {
      const searchable = `${row.title || ''} ${row.description || ''} ${row.author_name || ''}`.toLowerCase();
      return !query || searchable.includes(query);
    });
    if (state.currentExploreFilter === 'saved') rows = rows.filter(row => state.savedIds.has(row.id));
    grid.replaceChildren();
    rows.forEach(row => {
      if (validThemeData(row.theme_data)) grid.appendChild(createExploreCard(row));
    });
    empty.hidden = grid.childElementCount > 0;
    if (state.currentExploreFilter === 'saved') {
      const heading = $('.explore-empty h3');
      const para = $('.explore-empty p');
      if (heading) heading.textContent = 'No saved themes yet';
      if (para) para.textContent = 'Tap the star on a community theme to keep it in your saved list.';
    } else if (state.exploreMine && grid.childElementCount === 0) {
      const heading = $('.explore-empty h3');
      const para = $('.explore-empty p');
      if (heading) heading.textContent = 'You have not published a theme yet';
      if (para) para.textContent = 'Create a design and publish it to see it here.';
    } else {
      const heading = $('.explore-empty h3');
      const para = $('.explore-empty p');
      if (heading) heading.textContent = 'No themes here yet';
      if (para) para.textContent = 'Be the first to share a design with the Miveyo community.';
    }
    $('#explore-load-more-wrap').hidden = !state.exploreHasMore || state.currentExploreFilter === 'saved';
  }

  async function fetchExplore(reset = true) {
    if (reset) {
      state.exploreRows = [];
      state.exploreOffset = 0;
    }
    const grid = $('#explore-grid');
    if (grid && reset) grid.innerHTML = '<div class="explore-loading">Loading community themes…</div>';

    if (state.currentExploreFilter === 'saved' && state.savedIds.size === 0) {
      state.exploreRows = [];
      state.exploreHasMore = false;
      renderExplore();
      return;
    }

    try {
      let request = supabase.from('browser_theme_community')
        .select('id,user_id,title,description,theme_data,wallpaper_path,wallpaper_sha256,author_name,author_avatar_url,apply_count,created_at,status')
        .eq('status', 'published');

      if (state.currentExploreFilter === 'saved') {
        request = request.in('id', [...state.savedIds]);
      } else if (state.exploreMine) {
        if (!state.user) {
          state.exploreRows = [];
          state.exploreHasMore = false;
          renderExplore();
          return;
        }
        request = request.eq('user_id', state.user.id);
      }

      if (state.currentExploreFilter === 'popular') request = request.order('apply_count', { ascending: false }).order('created_at', { ascending: false });
      else request = request.order('created_at', { ascending: false });

      const start = state.exploreOffset;
      const end = state.currentExploreFilter === 'saved' ? Math.max(0, state.savedIds.size - 1) : start + PAGE_SIZE - 1;
      const { data, error } = await request.range(start, end);
      if (error) throw error;

      const safeRows = (data || []).filter(row => row && validThemeData(row.theme_data));
      state.exploreRows = reset ? safeRows : state.exploreRows.concat(safeRows);
      state.exploreOffset = start + (data || []).length;
      state.exploreHasMore = state.currentExploreFilter !== 'saved' && (data || []).length === PAGE_SIZE;
      renderExplore();
    } catch (error) {
      console.error('[Theme Studio] Explore load failed:', error);
      state.exploreRows = [];
      state.exploreHasMore = false;
      $('#explore-grid').replaceChildren();
      $('#explore-empty').hidden = false;
      $('.explore-empty h3').textContent = 'Community themes could not be loaded';
      $('.explore-empty p').textContent = String(error.message || '').includes('browser_theme_community') || String(error.message || '').includes('is_valid_browser_theme_data')
        ? 'Run the supplied community SQL setup in your Miveyo Supabase project, then refresh.'
        : 'Check your connection and refresh the page.';
      $('#explore-load-more-wrap').hidden = true;
    }
  }

  async function deleteOwnTheme(row) {
    if (!state.user || row.user_id !== state.user.id) return;
    if (!window.confirm(`Delete “${row.title}” from Explore? This cannot be undone.`)) return;
    const { error } = await supabase.from('browser_theme_community').delete().eq('id', row.id).eq('user_id', state.user.id);
    if (error) { toast(error.message, 'error'); return; }
    if (row.wallpaper_path) {
      const { error: storageError } = await supabase.storage.from(BUCKET).remove([row.wallpaper_path]);
      if (storageError) console.warn('[Theme Studio] Theme row deleted but wallpaper cleanup failed:', storageError.message);
    }
    state.exploreRows = state.exploreRows.filter(item => item.id !== row.id);
    state.savedIds.delete(row.id);
    saveFavorites();
    renderExplore();
    toast('Your theme has been deleted.', 'success');
  }

  function openReportDialog(themeId) {
    if (!state.user) {
      sessionStorage.setItem('miveyo.theme.pending-action', 'report');
      sessionStorage.setItem('miveyo.theme.pending-report-id', themeId);
      beginMiveyoOAuth();
      return;
    }
    state.reportThemeId = themeId;
    const dialog = $('#studio-report-dialog');
    if (typeof dialog.showModal === 'function') dialog.showModal();
  }

  async function submitReport() {
    if (!state.user || !state.reportThemeId) return;
    const reason = $('#studio-report-reason').value;
    const button = $('#studio-report-submit');
    button.disabled = true;
    try {
      const { error } = await supabase.from('browser_theme_reports').insert({
        theme_id: state.reportThemeId,
        reporter_id: state.user.id,
        reason
      });
      if (error) throw error;
      $('#studio-report-dialog').close();
      toast('Report submitted. Thank you for helping keep Explore safe.', 'success');
    } catch (error) {
      toast(error.message.includes('duplicate') ? 'You have already reported this theme.' : error.message, 'error');
    } finally {
      button.disabled = false;
      state.reportThemeId = null;
    }
  }

  function setExploreFilter(filter) {
    state.currentExploreFilter = filter;
    state.exploreMine = false;
    $$('[data-explore-filter]').forEach(button => {
      const active = button.dataset.exploreFilter === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    fetchExplore(true);
  }

  function showMyUploads() {
    state.exploreMine = true;
    state.currentExploreFilter = 'latest';
    if (!state.user) {
      sessionStorage.setItem('miveyo.theme.pending-action', 'my-uploads');
      beginMiveyoOAuth();
      return;
    }
    $$('[data-explore-filter]').forEach(button => {
      const active = button.dataset.exploreFilter === 'latest';
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    fetchExplore(true);
  }

  function wireUi() {
    $$('[data-theme-type]').forEach(button => button.addEventListener('click', () => requestThemeType(button.dataset.themeType)));
    $$('[data-editor-section]').forEach(button => button.addEventListener('click', () => {
      const section = button.dataset.editorSection;
      $$('[data-editor-section]').forEach(item => item.classList.toggle('active', item === button));
      $('#studio-colors-section').hidden = section !== 'colors';
      $('#studio-wallpaper-section').hidden = section !== 'wallpaper';
    }));
    $$('[data-edit-mode]').forEach(button => button.addEventListener('click', () => setEditingMode(button.dataset.editMode)));
    $$('[data-preview-mode]').forEach(button => button.addEventListener('click', () => setPreviewMode(button.dataset.previewMode)));
    $$('[data-preview-view]').forEach(button => button.addEventListener('click', () => setPreviewView(button.dataset.previewView)));
    $$('[data-background-mode]').forEach(button => button.addEventListener('click', () => setBackgroundMode(button.dataset.backgroundMode)));
    $$('[data-explore-filter]').forEach(button => button.addEventListener('click', () => setExploreFilter(button.dataset.exploreFilter)));

    $('#studio-title').addEventListener('input', updateDraftStorage);
    $('#studio-description').addEventListener('input', () => { updateDescriptionCount(); updateDraftStorage(); });
    $('#studio-newtab-color').addEventListener('input', event => {
      themeData.newTab.colors[state.editingMode] = event.target.value.toUpperCase();
      themeData.newTab.color = themeData.newTab.colors.light;
      updatePreview();
      updateDraftStorage();
    });
    $('#studio-wallpaper-file').addEventListener('change', event => {
      const file = event.target.files?.[0] || null;
      if (file) {
        validateWallpaper(file).then(() => setWallpaperFile(file)).catch(error => {
          setWallpaperFile(null);
          toast(error.message, 'error');
        });
      } else setWallpaperFile(null);
    });
    $('#studio-wallpaper-remove').addEventListener('click', () => setWallpaperFile(null));
    $('#studio-save-draft').addEventListener('click', saveDraft);
    $('#studio-export').addEventListener('click', exportTheme);
    $('#studio-import-file').addEventListener('change', event => {
      const file = event.target.files?.[0];
      importTheme(file).catch(error => toast(error.message || 'Could not import that file.', 'error')).finally(() => { event.target.value = ''; });
    });
    $('#studio-reset').addEventListener('click', resetEditor);
    $('#studio-import-browser').addEventListener('click', importCurrentBrowserThemeFromNative);
    $('#studio-apply').addEventListener('click', () => applyTheme());
    $('#studio-publish').addEventListener('click', publishTheme);
    $('#miveyo-auth-button').addEventListener('click', async () => {
      if (!state.user) { beginMiveyoOAuth(); return; }
      const { error } = await supabase.auth.signOut();
      if (error) toast(error.message, 'error'); else toast('Signed out of Miveyo.', 'success');
    });
    $('#explore-search').addEventListener('input', renderExplore);
    $('#explore-my-themes').addEventListener('click', showMyUploads);
    $('#explore-create-theme').addEventListener('click', () => requestThemeType('customize'));
    $('#explore-empty-create').addEventListener('click', () => requestThemeType('customize'));
    $('#explore-load-more').addEventListener('click', () => fetchExplore(false));
    $('#studio-report-submit').addEventListener('click', submitReport);
    $('#studio-report-dialog').addEventListener('click', event => {
      if (event.target === $('#studio-report-dialog')) $('#studio-report-dialog').close();
    });
    window.addEventListener('dnsbrowser-current-theme-result', event => {
      importCurrentBrowserTheme(event.detail || {}).catch(error => toast(error.message || 'Could not import the browser theme.', 'error'));
    });

    window.addEventListener('dnsbrowser-custom-theme-result', async event => {
      const result = event.detail || {};
      state.pendingApplyId = null;
      const appliedRow = state.pendingApplyRow;
      state.pendingApplyRow = null;

      if (result.success && appliedRow?.id && state.user) {
        try {
          // The database uses PRIMARY KEY (theme_id, user_id), so this user
          // is counted only once even when they apply the same theme again.
          const { error: recordError } = await supabase.rpc('increment_browser_theme_apply_count', {
            p_theme_id: appliedRow.id
          });
          if (recordError) throw recordError;

          const { data: latest, error: readError } = await supabase
            .from('browser_theme_community')
            .select('apply_count')
            .eq('id', appliedRow.id)
            .maybeSingle();
          if (readError) throw readError;

          if (latest) {
            appliedRow.apply_count = Number(latest.apply_count) || 0;
            const cached = state.exploreRows.find(row => row.id === appliedRow.id);
            if (cached) cached.apply_count = appliedRow.apply_count;
            if (state.currentExploreFilter === 'popular') {
              state.exploreRows.sort((left, right) =>
                Number(right.apply_count || 0) - Number(left.apply_count || 0) ||
                new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
              );
            }
            renderExplore();
          }
        } catch (error) {
          console.warn('[Theme Studio] Unique-user install count update failed:', error.message);
        }
      }

      toast(result.message || (result.success ? 'Custom theme applied.' : 'Could not apply custom theme.'), result.success ? 'success' : 'error');
    });
  }

  async function initializeAuth() {
    const { data } = await supabase.auth.getSession();
    await loadProfile(data.session?.user || null);
    state.authReady = true;

    const pendingAction = sessionStorage.getItem('miveyo.theme.pending-action');
    if (state.user && pendingAction === 'customize') {
      sessionStorage.removeItem('miveyo.theme.pending-action');
      activateThemeType('customize');
    } else if (state.user && pendingAction === 'publish') {
      sessionStorage.removeItem('miveyo.theme.pending-action');
      activateThemeType('customize');
      await publishTheme();
    } else if (state.user && pendingAction === 'report') {
      sessionStorage.removeItem('miveyo.theme.pending-action');
      state.reportThemeId = sessionStorage.getItem('miveyo.theme.pending-report-id') || null;
      sessionStorage.removeItem('miveyo.theme.pending-report-id');
      if (state.reportThemeId && /^[0-9a-f-]{36}$/i.test(state.reportThemeId)) {
        activateThemeType('explore');
        const reportDialog = $('#studio-report-dialog');
        if (typeof reportDialog.showModal === 'function') reportDialog.showModal();
      } else {
        state.reportThemeId = null;
      }
    } else if (state.user && (state.exploreMine || pendingAction === 'my-uploads')) {
      sessionStorage.removeItem('miveyo.theme.pending-action');
      state.exploreMine = true;
      state.currentExploreFilter = 'latest';
      activateThemeType('explore');
      await fetchExplore(true);
    } else {
      activateThemeType('explore');
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => loadProfile(session?.user || null).then(() => {
        state.authReady = true;
        if (!state.user && state.activeThemeType === 'customize') activateThemeType('explore');
        if (state.exploreMine) fetchExplore(true);
      }));
    });
  }

  async function initialize() {
    restoreDraft();
    if (sessionStorage.getItem('miveyo.theme.pending-action') === 'my-uploads') {
      state.exploreMine = true;
      state.currentExploreFilter = 'latest';
    }
    try { await restoreWallpaperDraft(); }
    catch (error) { console.warn('[Theme Studio] Local wallpaper draft could not be restored:', error); }
    renderColorFields();
    renderAdvancedColorFields();
    setEditingMode('light');
    setPreviewMode('light');
    setBackgroundMode(state.backgroundMode);
    updateDescriptionCount();
    updatePreview();
    wireUi();
    activateThemeType('explore');
    state.authInitialization = initializeAuth().catch(error => {
      state.authReady = true;
      console.warn('[Theme Studio] Miveyo authentication could not be initialized:', error);
      renderAccount();
      activateThemeType('explore');
    });
    fetchExplore(true);
  }

  initialize();
})();
