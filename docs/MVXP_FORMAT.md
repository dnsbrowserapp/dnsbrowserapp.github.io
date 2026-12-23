# MVXP package format (v1)

A `.mvxp` file is a ZIP archive renamed with the `.mvxp` extension. The archive root must contain `manifest.json` and the HTML entry point.

## Limits enforced by DNS Browser

- Compressed package: maximum 50 MiB.
- Expanded content: maximum 100 MiB.
- Maximum 2,048 ZIP entries.
- `manifest.json`: maximum 256 KiB.
- Duplicate paths, absolute paths, drive paths, `.` / `..` path segments and symbolic links are rejected.
- App ID: lowercase `a-z`, digits and hyphens, maximum 64 characters.
- Entry file must be `.html` or `.htm` and remain inside the app directory.

## Example layout

```text
hello-world.mvxp
├── manifest.json
├── index.html
├── styles.css
└── app.js
```

## Manifest

```json
{
  "id": "hello-world",
  "name": "Hello World",
  "version": "1.0.0",
  "description": "A simple DNS Browser app.",
  "author": "Example developer",
  "entry": "index.html",
  "permissions": []
}
```

Allowed permissions in v1:

- `browser.openurl`
- `browser.readcurrenturl`
- `browser.notify`

Unknown permissions are ignored by the current installer. A permission must be declared and explicitly approved before use.

## Runtime

Apps are extracted under `%LOCALAPPDATA%\Miveyo\DNS Browser\Apps\Installed\<id>`. The current v1 runtime loads the local entry file in a normal DNS Browser tab. Private windows do not expose the app bridge. Do not treat this as a hardened sandbox: app content is untrusted, and the current file-origin runtime is a first version. Do not place secrets in app packages or grant permissions to apps you do not trust.

## Publishing

Marketplace uploads are stored privately and begin in `pending` state. A maintainer must inspect the source and package before changing the database status to `published`. A static website must never contain a Supabase service-role key or self-approve submissions.
