import { defineConfig } from 'vite';

export default defineConfig({
  // Relative links, so the built site works from any web address, including a subfolder.
  base: './',
  // A missing file gives a real "not found" instead of quietly returning the home page.
  appType: 'mpa',
  // three.js and the town code are large on purpose; don't warn about it on every build.
  build: { chunkSizeWarningLimit: 1500 },
});
