import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  // WXT only adds the Vue plugin to builds
  plugins: [WxtVitest(), vue()],
  test: {
    environment: 'jsdom',
  },
});
