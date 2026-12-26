# Reviewer notes

Check them against the finished extension before uploading. Enter the login details only in the store dashboards, never
here.

## Test instructions

For the Chrome Web Store and Mozilla.

The extension exports threads from Yooco forums (yooco.de), so it needs a forum account. Please use our demo forum. All its content is made up.

1. Log in at https://post-exporter-test.yooco.de with the test account: [USERNAME] / [PASSWORD]
2. Click the Post Exporter icon in the toolbar. A new tab opens. Keep the forum tab open.
3. Choose "English" at the top right if needed, then click "Agree and continue".
4. Check "HTML files" and "Images", then click "Select all" and "Start export".
5. Allow access to yooco.de when the browser asks. It is only used to download images.
6. A ZIP file with the exported threads is downloaded.

One image in the demo forum is hosted on another website. It is linked instead of downloaded, which is intended.

## Build instructions

Only for Mozilla, together with the source code.

Requirements: Ubuntu 24.04, Node.js 26 or newer (not the default version 24), pnpm 12.31.0.

1. `npm install -g pnpm@12.31.0`
2. In the folder with `package.json`: `pnpm install --frozen-lockfile`
3. `pnpm build:firefox`

The result is in `.output/firefox-mv3`. The code is bundled by WXT and Vite.

## Validation warning

Only for Mozilla. Check the version of Vue before uploading.

The validation warning "Unsafe assignment to innerHTML" comes from the Vue runtime (@vue/runtime-dom 3.5.48), which is included unmodified and minified. The extension's own code does not assign innerHTML and does not use v-html. Content from forum posts is never inserted into the extension's page as HTML.
