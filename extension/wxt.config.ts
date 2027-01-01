// oxlint-disable-next-line import/no-nodejs-modules -- Only runs during the build
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  // So that every file shows what it uses, and `core` cannot use the extension unnoticed
  imports: false,
  vite: () => ({
    plugins: [tailwindcss()],
    build: {
      // So that problem reports show where in the code an error happened
      minify: false,
      // Without comments that contain folders. Mozilla's reviewers should get the same files, wherever they build them
      rolldownOptions: { experimental: { attachDebugInfo: 'none' } },
    },
  }),
  hooks: {
    // Most licences require that they are included. WXT builds each entrypoint on its own, so each needs its own file
    'vite:build:extendConfig': ([entrypoint], config) => {
      config.build = { ...config.build, license: { fileName: `licenses/${entrypoint!.name}.md` } };
    },
    'build:publicAssets': (_, files) => {
      files.push(
        // Not in these files, because they only list code and not styles or fonts
        {
          absoluteSrc: resolve('node_modules/tailwindcss/LICENSE'),
          relativeDest: 'licenses/tailwindcss.txt',
        },
        {
          absoluteSrc: resolve('node_modules/@fontsource/solway/LICENSE'),
          relativeDest: 'licenses/solway.txt',
        },
        // WXT's own package does not contain its licence, but this one from the same project does
        {
          absoluteSrc: resolve('node_modules/@wxt-dev/module-vue/LICENSE'),
          relativeDest: 'licenses/wxt.txt',
        },
      );
    },
  },
  // Firefox would otherwise use Manifest V2
  manifestVersion: 3,
  manifest: {
    name: 'Post Exporter',
    // In the language of the browser, from `public/_locales`
    description: '__MSG_description__',
    default_locale: 'en',
    // Older versions do not know `Uint8Array.fromBase64`
    minimum_chrome_version: '140',
    // Without a popup, a click on the icon reaches the background script
    action: { default_title: 'Post Exporter' },
    // The first two only allow access to the forum tab, and only after a click on the icon. The last one saves settings
    permissions: ['activeTab', 'scripting', 'storage'],
    // Yooco's image servers, and all websites for images from there. Requested when exporting, not when installing
    optional_host_permissions: ['https://*.yooco.de/*', 'https://*/*'],
    browser_specific_settings: {
      gecko: {
        // Cannot be changed after publishing
        id: 'post-exporter-extension@hammerl.dev',
        // Older versions do not know `data_collection_permissions`, or even `optional_host_permissions`
        strict_min_version: '140.0',
        data_collection_permissions: { required: ['none'] },
      },
    },
  },
});
