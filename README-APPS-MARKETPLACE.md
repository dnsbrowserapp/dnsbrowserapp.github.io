# DNS Browser Apps marketplace patch

This patch targets `dnsbrowserapp/dnsbrowserapp.github.io` and keeps the existing Theme Studio at `/`.

## Add these files

- `apps.html`
- `assets/css/apps-marketplace.css`
- `assets/js/apps-marketplace.js`
- `developers/index.html`
- `developers/api.html`
- `docs/MVXP_FORMAT.md`
- `samples/hello-world.mvxp`
- `supabase/dns-browser-apps.sql`

## Update existing files

- `index.html`: add the Apps link in the desktop and mobile navigation using `patches/index.html.patch`.
- `assets/js/miveyo-oauth-callback.js`: replace with the supplied version. It accepts only `/apps.html` as an alternate return destination; all other values fall back to `/#themes`.
- `oauth/callback.html`: no config change is required. Its existing script tag loads the updated callback module.
- `assets/js/miveyo-oauth-config.js`: leave unchanged. The marketplace reads the existing configuration and reuses the already registered callback URI.

## Supabase

Run `supabase/dns-browser-apps.sql` in the existing DNS Browser Cloud project. The bucket is private; packages are downloadable only when their database row is published or the requester owns the submission. Do not add a service-role key to the website.

## Submission flow

1. User signs in through the existing Miveyo OAuth client (PKCE).
2. The browser reuses the same-origin Supabase session as Theme Studio.
3. The `.mvxp` archive is uploaded under `<auth.uid>/<random>.mvxp`.
4. A database row is inserted with `status='pending'`.
5. The public catalogue queries only `status='published'`.
6. A maintainer manually reviews and publishes the app.

The first release downloads a signed `.mvxp` package. The user then installs it from DNS Browser Settings → DNS Browser Apps. This patch does not pretend that the website can remotely install into the desktop browser; native one-click installation needs an additional allowlisted CefSharp message handler.
