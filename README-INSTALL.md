# DNS Browser Unified Store — upload patch

This update gives `dnsbrowserapp.github.io` one Chrome Web Store-inspired storefront with Discover, Apps and Themes navigation.

## Important: preserve the existing working pages first

In the GitHub repository `dnsbrowserapp/dnsbrowserapp.github.io`, make copies of the current files before replacing them:

1. Copy the existing root `index.html` to `theme-studio.html`.
2. Copy the existing `apps.html` to `apps-catalog.html`.

Do not delete or move the existing `assets/` directory, Supabase configuration, OAuth callback, developer pages, moderation pages, or theme/app data.

## Upload these files

Upload the files from this patch to the repository root, preserving folders:

- Replace `index.html` with the new unified storefront shell.
- Replace `apps.html` with the compatibility redirect (the old catalogue is preserved as `apps-catalog.html`).
- Add `apps/index.html` so `/apps` and `/apps/` open the unified Apps view.
- Add `assets/css/unified-store.css`.
- Add `assets/js/unified-store.js`.

The new storefront embeds the two original pages from `theme-studio.html` and `apps-catalog.html`. It hides their duplicate headers/footers and applies the shared store theme so their existing functionality continues to work.

## Preserve the original apps catalogue path

The new `index.html` loads `/apps-catalog.html?embed=1`. Make sure the copy from step 2 is named exactly `apps-catalog.html` at the repository root.

## Features

- One shared store shell with Discover, Apps and Themes sections.
- Chrome Web Store-inspired top search, left navigation, app cards and responsive layout.
- Shared light/dark theme preference across the shell and embedded pages.
- Store sign-in and app submission buttons forward to the existing Miveyo OAuth and Supabase marketplace flow.
- The current Theme Studio editor, wallpaper store, community gallery, app catalogue, and review-only publishing flow remain in their original files.
- `/apps`, `/apps/`, `/apps.html`, and the `/#apps` view all lead to the unified Apps section.

No Supabase tables, policies, Storage buckets, OAuth client IDs, callback URLs, Cloudflare Worker routes, or secrets are changed.

## Test after upload

1. Open `https://dnsbrowserapp.github.io/`.
2. Switch between Discover, Apps and Themes.
3. Search from the top bar and verify app results filter.
4. Open Sign in and verify the existing Miveyo OAuth flow returns to the Apps section.
5. Open Submit an app and verify the existing submission dialog still works.
6. Open `https://dnsbrowserapp.github.io/apps/` and confirm it redirects to `/#apps`.
7. In DNS Browser, test downloading a published `.mvxp` package and applying a theme.

If the Themes view is opened outside DNS Browser, the original Theme Studio may show its existing browser-support notice; app browsing and submissions remain available.
