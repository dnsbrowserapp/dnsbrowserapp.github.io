/* Load after app-store.js. Existing wallpaper catalogue/install flow remains untouched. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const ids = new Set(['classic','ruby','ocean','emerald','violet']);
  const grid = $('#browser-theme-grid');
  const loading = $('#browser-theme-loading');
  const empty = $('#browser-theme-empty');
  const tabs = $$('[data-theme-type]');
  const panels = $$('[data-theme-panel]');
  const themes = new Map();
  let current = null, pending = null, toastTimer = 0;
  function notify(message, type) {
    let toast = document.querySelector('.browser-theme-toast');
    if (!toast) { toast = el('div','browser-theme-toast'); toast.setAttribute('role','status'); toast.setAttribute('aria-live','polite'); document.body.appendChild(toast); }
    toast.textContent = message; toast.className = 'browser-theme-toast show ' + (type || 'info');
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toast.classList.remove('show'), 5000);
  }
  const bridge = () => { const b = window.CefSharp || window.cefSharp; return b && typeof b.PostMessage === 'function' ? b : null; };
  const el = (tag, cls, value) => { const n = document.createElement(tag); if (cls) n.className = cls; if (value !== undefined) n.textContent = value; return n; };
  function setType(type) { tabs.forEach(t => { const active=t.dataset.themeType===type; t.classList.toggle('active',active); t.setAttribute('aria-selected',String(active)); t.tabIndex=active?0:-1; }); panels.forEach(p => p.hidden=p.dataset.themePanel!==type); }
  tabs.forEach(t => t.addEventListener('click',()=>setType(t.dataset.themeType)));
  $$('[data-open-theme-type]').forEach(a=>a.addEventListener('click',()=>setType(a.dataset.openThemeType)));
  function card(theme) {
    const c=el('article','browser-theme-card'); c.dataset.browserThemeCard=theme.id;
    const preview=el('div','browser-theme-preview');
    ['light','dark'].forEach(mode=>{ const p=theme.preview[mode], sample=el('div','browser-theme-sample'); sample.style.cssText=`--sample-window:${p.window};--sample-rail:${p.rail};--sample-surface:${p.surface};--sample-selected:${p.selected};--sample-accent:${theme.accent}`; const label=el('span','browser-theme-mode-label',mode); const top=el('div','browser-theme-mini-top'); top.append(el('i','browser-theme-mini-dot'),el('i','browser-theme-mini-line')); const layout=el('div','browser-theme-mini-layout'); const rail=el('div','browser-theme-mini-rail'); rail.append(el('i'),el('i','selected'),el('i')); const main=el('div','browser-theme-mini-main'); main.append(el('div','browser-theme-mini-address'),el('div','browser-theme-mini-tab')); const content=el('div','browser-theme-mini-content'); content.append(el('i'),el('i'),el('i')); main.append(content); layout.append(rail,main); sample.append(label,top,layout); preview.append(sample); });
    const info=el('div','browser-theme-card-info'), row=el('div','browser-theme-title-row'); row.append(el('h3','',theme.name),el('span','browser-theme-kind','Browser palette')); const desc=el('p','',theme.description), bottom=el('div','browser-theme-card-bottom'); bottom.append(el('span','browser-theme-status','Built-in preset')); const btn=el('button','browser-theme-action','Use theme →'); btn.type='button'; btn.dataset.browserTheme=theme.id; bottom.append(btn); info.append(row,desc,bottom); c.append(preview,info); return c;
  }
  function refresh() { if(!grid)return; const hasBridge=!!bridge(); grid.querySelectorAll('[data-browser-theme-card]').forEach(c=>{ const id=c.dataset.browserThemeCard, b=c.querySelector('[data-browser-theme]'), s=c.querySelector('.browser-theme-status'), active=id===current, busy=id===pending; c.classList.toggle('is-current',active); s.textContent=active?'Currently selected':'Built-in preset'; b.disabled=busy||pending!==null||!hasBridge||active; b.textContent=busy?'Applying…':active?'Current theme ✓':hasBridge?'Use theme →':'Open in DNS Browser'; }); }
  async function load() { if(!grid||grid.dataset.loaded)return; grid.dataset.loaded='1'; try { const r=await fetch('browser-themes/catalog.json?v='+Date.now(),{cache:'no-store'}); if(!r.ok)throw Error('Catalogue request failed ('+r.status+')'); const data=await r.json(); if(!Array.isArray(data.themes))throw Error('Invalid browser theme catalogue'); data.themes.forEach(t=>{ if(!t||!ids.has(t.id)||!/^#[0-9a-f]{6}$/i.test(t.accent||''))return; for(const mode of ['light','dark'])for(const key of ['window','rail','surface','selected'])if(!/^#[0-9a-f]{6}$/i.test(t.preview?.[mode]?.[key]||''))return; themes.set(t.id,t); }); [...themes.values()].forEach(t=>grid.append(card(t))); loading.hidden=true; empty.hidden=themes.size>0; refresh(); if(bridge())bridge().PostMessage({type:'dnsbrowser_get_browser_theme'}); } catch(e) { console.error('[DNS STORE] Browser themes:',e); loading.hidden=true; empty.hidden=false; empty.textContent='Could not load browser themes. Refresh the page and try again.'; } }
  grid?.addEventListener('click',e=>{ const b=e.target.closest('[data-browser-theme]'); if(!b||b.disabled)return; const id=b.dataset.browserTheme; if(!themes.has(id))return; const api=bridge(); if(!api){ notify('Open this store inside DNS Browser 3.0 to apply a browser theme.','error');return;} pending=id;refresh(); api.PostMessage({type:'dnsbrowser_apply_browser_theme',themeId:id}); });
  window.addEventListener('dnsbrowser-browser-theme-result',e=>{const r=e.detail||{},id=typeof r.themeId==='string'?r.themeId:''; if(r.isQuery){current=r.success&&ids.has(id)?id:null;refresh();return;} pending=null; if(r.success&&ids.has(id)){current=id; notify((themes.get(id)?.name||id)+' is now applied. Your Light/Dark mode was left unchanged.','success');} else notify(r.message||'Could not apply browser theme.','error'); refresh();});
  load();
})();
