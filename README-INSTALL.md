# DNS Browser App Store — publisher, screenshots and downloads

This patch adds Chrome Web Store-style app cards and app detail pages to the unified DNS Browser storefront.

## Website files

Extract the website ZIP into the root of `dnsbrowserapp/dnsbrowserapp.github.io`, preserving its folders. It updates:

- `apps-catalog.html` — publisher identity, detail view, screenshot gallery and app statistics.
- `assets/js/apps-marketplace.js` — catalogue loading, publisher profiles, app detail navigation and counted downloads.
- `assets/css/apps-marketplace.css` — card, publisher and detail-page design.
- `assets/js/miveyo-oauth-config.js` — adds the public storefront Worker URL; OAuth client values are retained.
- `admin/index.html`, `admin/admin.js`, `admin/admin.css` — adds screenshot publishing to the existing password-protected App Moderation UI.
- `apps-data/download-counts.json` — website-hosted download counter data.
- Small README files under `assets/apps/` and `apps-data/details/`.

Do not replace the unified `index.html`, `assets/js/unified-store.js`, or Theme Studio files. The existing iframe already loads `apps-catalog.html`.

## Cloudflare Worker update

The separate Worker ZIP contains the updated `cloudflare-worker/src/index.js` and the existing known `wrangler.jsonc`. Replace the `src/index.js` in your local merged admin Worker folder. Keep all existing Cloudflare secrets; no new secret is required. Deploy from that Worker folder with:

```powershell
npx.cmd wrangler deploy
```

The Worker continues to use the existing `GITHUB_TOKEN`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`), `ADMIN_PASSWORD`, and `SESSION_SECRET` secrets. Do not copy secret values into the website.

## How it works

- Publisher names, usernames and avatar URLs are read server-side from the existing `public.profiles` table using the existing Supabase Worker secret. Only display name, username and public avatar URL are returned. No email or owner ID is exposed in the public catalogue.
- Published app cards open a detail page with description, publisher, version, date added, screenshot gallery and total downloads.
- In `/admin/`, sign in, open **App moderation**, expand **Store screenshots** on an app, choose PNG/JPEG/WebP previews (up to 6 images, 8 MB each), and save. Use **Replace existing screenshots** to swap the current gallery. The Worker writes binaries into `assets/apps/<app-id>/` and metadata into `apps-data/details/<app-id>.json` in this website repository. Screenshots are website files, not Supabase Storage.
- Public package downloads go through the Cloudflare Worker. After the package is fetched successfully, the Worker increments `apps-data/download-counts.json` in GitHub and returns the new count in `X-App-Download-Count`. No SQL migration or new table is used.
- Download counts start at zero for existing apps when this tracking is deployed. Downloads made through the old direct Supabase signed URLs are not retroactively included. Only future downloads through the new storefront button are counted.

## Deploy and test

1. Upload the Website ZIP contents to the GitHub Pages repository root.
2. Replace the Worker source and deploy it using Wrangler. Keep existing Worker secrets.
3. Open `https://dnsbrowserapp.github.io/` and choose **Apps**. Each card should show the publisher avatar/name and current download count.
4. Open an app card to view its detail page.
5. In `/admin/` → **App moderation**, upload screenshots for a published app. They will be visible from its detail page after GitHub Pages updates.
6. Download the app from its detail page. The total should increase after the Worker has written the updated count file.

No Supabase SQL changes are included or required.
