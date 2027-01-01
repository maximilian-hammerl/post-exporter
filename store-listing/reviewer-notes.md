# Reviewer notes

Everything from "Test instructions" on is sent to Mozilla with every new version, so write it for the reviewers. The
"Extension" workflow fills in the login details, never enter them here.

For the Chrome Web Store, copy the test instructions into its dashboard by hand, without the line with the test account.
It has its own fields for the login, and allows at most 500 characters.

## Test instructions

Test account: [USERNAME] / [PASSWORD]

1. Log in at https://post-exporter-test.yooco.de (all content is made up).
2. Click the extension's icon. Keep the forum tab open.
3. Choose "English", then "Agree and continue".
4. Click "Select all", "Continue" and "Start export". Allow access to yooco.de, used only for images.
5. A ZIP file is downloaded.

To test the optional access to all websites, choose "Save all images" in step 4. Posts can contain images from any website. All access is removed after each export.

## Build instructions

Requirements: Ubuntu 24.04, Node.js 26 or newer (not the default version 24), pnpm 12.31.0.

1. `npm install -g pnpm@12.31.0`
2. In the folder with `package.json`: `pnpm install --frozen-lockfile`
3. `pnpm build:firefox`

The result is in `.output/firefox-mv3`. The code is bundled by WXT and Vite.

## Validation warning

The validation warning "Unsafe assignment to innerHTML" comes from the Vue runtime (@vue/runtime-dom, part of vue in the version from package.json), which is included unmodified. The extension's own code does not assign innerHTML and does not use v-html. Content from forum posts is never inserted into the extension's page as HTML.
