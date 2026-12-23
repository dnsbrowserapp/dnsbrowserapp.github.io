# DNS Browser Store — submission screenshots and app removal update

This update completes the app marketplace submission and administration flow.

## Website files

Upload the contents of this folder to the root of `dnsbrowserapp/dnsbrowserapp.github.io`, preserving folder paths. It includes:

- `index.html` and `assets/css/unified-store.css` — add an **Admin** shortcut to the main unified storefront header.
- `apps-catalog.html`, `assets/js/apps-marketplace.js`, `assets/css/apps-marketplace.css` — allow app publishers to attach up to six PNG/JPEG/WebP screenshots during submission. Images are stored in the website repository, not Supabase Storage.
- `admin/admin.js` and `admin/admin.css` — add a **Remove published app** action in App Moderation.
- Existing marketplace detail, publisher, download-count and screenshot publishing files from the previous patch.

The main `index.html` is intentionally included in this update because the Admin shortcut belongs in the unified storefront header. It retains the existing Apps and Themes iframe layout. Do not replace `theme-studio.html`, `assets/js/unified-store.js`, or unrelated site files.

## Worker update

Replace the existing merged admin Worker's `src/index.js` with the `src/index.js` in the separate Worker ZIP, then deploy from the folder containing `wrangler.jsonc`:

```powershell
npx.cmd wrangler deploy
```

Keep the existing Cloudflare secrets. No new secrets or Supabase SQL changes are required.

## New behaviour

- The main storefront header now includes **Admin**, linking to `/admin/`.
- During app submission, developers can optionally select up to six screenshots (PNG, JPEG or WebP; maximum 8 MB each). The Worker validates the signed-in Supabase user and confirms they own the pending submission before writing screenshots to `assets/apps/<app-id>/` and metadata to `apps-data/details/<app-id>.json` in the website repository.
- In `/admin/` → **App moderation** → **Published**, each app has a **Remove published app** action. After confirmation, the Worker deletes the app package from the existing `dns-browser-apps` Supabase Storage bucket, removes its website screenshot files and detail metadata, removes its download-count entry, and deletes its database row. This is permanent.
- The existing admin screenshot editor remains available for adding/replacing screenshots after submission.

## Upload order

1. Upload the Website ZIP contents to the GitHub Pages repository root and commit.
2. Replace the Worker `src/index.js` and run `npx.cmd wrangler deploy` in the Worker folder.
3. Wait for GitHub Pages to deploy, then test the Admin link, a new app submission with screenshots, and app removal using a test published app.

No database schema or SQL migration is changed.
