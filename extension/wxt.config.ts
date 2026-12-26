import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  // Firefox would otherwise use Manifest V2
  manifestVersion: 3,
  manifest: {
    name: 'Post Exporter',
    browser_specific_settings: {
      gecko: {
        // Cannot be changed after publishing
        id: 'post-exporter@hammerl.dev',
        data_collection_permissions: { required: ['none'] },
      },
    },
  },
});
