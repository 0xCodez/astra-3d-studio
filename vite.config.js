import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const paths = ['light', 'flags', 'physics', 'inspection'];
const entry = file => fileURLToPath(new URL(file, import.meta.url));
const samples = Object.fromEntries(paths.map(slug => [slug, entry('./examples/' + slug + '/index.html')]));

export default defineConfig({
  base: './',
  build: {
    // Three.js is shared between independent viewers and absent from the index.
    rollupOptions: { input: { index: entry('./index.html'), ...samples } },
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 650,
  },
});
