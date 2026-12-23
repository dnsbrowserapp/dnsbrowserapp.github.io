DNS BROWSER STORE — 404 FIX

WHY IT HAPPENED
The unified index.html embeds two same-origin pages:
  /apps-catalog.html?embed=1
  /theme-studio.html?embed=1
Those source pages were never included in the uploaded patch, so GitHub Pages returned 404 inside the iframe.

FIX
This patch adds the missing pages using the original repository versions from the commit immediately before the unified-store upload. Theme Studio's support check also recognises embed=1 so it does not display the external-browser warning inside the unified store.

UPLOAD
Upload BOTH files to the ROOT of dnsbrowserapp/dnsbrowserapp.github.io:
  apps-catalog.html
  theme-studio.html

Do not replace index.html, apps.html, CSS, JS, OAuth callback, admin, developers, or Supabase files for this fix.

VERIFY
After GitHub Pages deployment, these URLs should load directly:
  https://dnsbrowserapp.github.io/apps-catalog.html?embed=1
  https://dnsbrowserapp.github.io/theme-studio.html?embed=1
Then open https://dnsbrowserapp.github.io/#apps and #themes in the unified store.

Existing dependent assets remain at their original paths:
  assets/css/app-store.css
  assets/css/app-store-ui.css
  assets/css/store-redesign.css
  assets/css/custom-theme-studio.css
  assets/css/apps-marketplace.css
  assets/js/app-store.js
  assets/js/store-theme.js
  assets/js/custom-theme-studio.js
  assets/js/apps-marketplace.js
  assets/js/miveyo-oauth-config.js
