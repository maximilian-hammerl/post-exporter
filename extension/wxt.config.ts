import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  vite: () => ({ plugins: [tailwindcss()] }),
  // Firefox would otherwise use Manifest V2
  manifestVersion: 3,
  manifest: {
    name: 'Post Exporter',
    // Without a popup, a click on the icon reaches the background script
    action: { default_title: 'Post Exporter' },
    // The first two only allow access to the forum tab, and only after a click on the icon. The last one saves settings
    permissions: ['activeTab', 'scripting', 'storage'],
    // Yooco's image servers. Requested when exporting, not when installing
    optional_host_permissions: ['https://*.yooco.de/*'],
    browser_specific_settings: {
      gecko: {
        // Cannot be changed after publishing
        id: 'post-exporter@hammerl.dev',
        // Older versions do not know `data_collection_permissions`, or even `optional_host_permissions`
        strict_min_version: '140.0',
        data_collection_permissions: { required: ['none'] },
      },
    },
  },
});
