DNS Browser Theme Store — UI redesign

What changed
- Replaced the oversized marketing hero with a compact Themes page heading.
- Removed the extra “coming soon” promo panel and the three-step explainer.
- Reworked the wallpaper catalogue into an add-ons-style layout with a filter rail, search, preview cards and clear install actions.
- Kept the existing wallpaper installer and browser-palette message bridge by retaining the app-store.js and browser-themes.js integrations.
- Matched the Miveyo site's typography, blue/teal accent gradient, navigation, rounded surfaces and restrained card styling.
- Added automatic OS dark-mode detection, a manual light/dark toggle and saved appearance preference.

Files
- index.html: replace the existing repository root index.html.
- assets/css/store-redesign.css: add this new stylesheet.
- assets/js/store-theme.js: add this new theme-switcher script.

Existing repository assets are still required and are intentionally not duplicated:
- assets/css/app-store.css
- assets/css/app-store-ui.css
- assets/css/browser-themes.css
- assets/js/app-store.js
- assets/js/browser-themes.js
- themes/catalog.json
- browser-themes/catalog.json

Preview
Open index.html?preview=1 in a normal browser to preview the design without the CefSharp bridge.

The archive contains only the changed/new files. It does not overwrite or replace your wallpaper catalogues, browser-theme catalogues, artwork, or admin files.
