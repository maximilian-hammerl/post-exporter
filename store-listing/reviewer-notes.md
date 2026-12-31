# Reviewer notes

Everything from "Test instructions" on is sent to Mozilla with every new version, so write it for the reviewers. The
"Extension" workflow fills in the login details, never enter them here. The Chrome Web Store only needs the test
instructions, which are entered in its dashboard.

## Test instructions

The extension exports threads from Yooco forums (yooco.de), so it needs a forum account. Please use our demo forum. All its content is made up.

1. Log in at https://post-exporter-test.yooco.de with the test account: [USERNAME] / [PASSWORD]
2. Click the Post Exporter icon in the toolbar. A new tab opens. Keep the forum tab open.
3. Choose "English" at the top right if needed, then click "Agree and continue".
4. Click "Select all" and "Continue". Keep "HTML file (.html)" and "Save images from the forum" selected, then click "Start export".
5. Allow access to yooco.de when the browser asks. It is only used to download images, and removed when the export ends.
6. A ZIP file with the exported threads is downloaded.

One image in the demo forum is hosted on another website. It is linked instead of downloaded, which is intended. To download it as well, choose "Save all images" in step 4. The browser then asks for access to all websites, because posts can contain images from any website. This access is removed in the same way.

## Build instructions

Requirements: Ubuntu 24.04, Node.js 26 or newer (not the default version 24), pnpm 12.31.0.

1. `npm install -g pnpm@12.31.0`
2. In the folder with `package.json`: `pnpm install --frozen-lockfile`
3. `pnpm build:firefox`

The result is in `.output/firefox-mv3`. The code is bundled by WXT and Vite.

## Validation warning

The validation warning "Unsafe assignment to innerHTML" comes from the Vue runtime (@vue/runtime-dom, part of vue in the version from package.json), which is included unmodified. The extension's own code does not assign innerHTML and does not use v-html. Content from forum posts is never inserted into the extension's page as HTML.
