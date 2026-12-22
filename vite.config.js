import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const paths = ['light', 'flags', 'physics', 'inspection'];
const entry = file => fileURLToPath(new URL(file, import.meta.url));
const samples = Object.fromEntries(paths.map(slug => [slug, entry('./examples/' + slug + '/index.html')]));

// Keep stable, shareable URLs under the Pages project path. Never glob work,
// renders or even the entire atlas folder into the public build.
const prefix = 'studio/atlas/';
const manifest = readFileSync(entry(prefix + 'SHA256SUMS'), 'utf8').trim().split(/\r?\n/);
const published = new Map(manifest.map(line => {
  const [hash, name] = line.split('  ');
  if (!/^(?:frames\/[a-z0-9-]+\.jpg|clips\/[a-z]+\.mp4|models\/[a-z]+\.glb|Astra-Field-Guide\.pdf|compare\.html)$/.test(name)) {
    throw Error('Unexpected publication path ' + name);
  }
  return [prefix + name, hash];
}));
function publicStudies() {
  return {
    name: 'publish-verified-studies',
    generateBundle(options, bundle) {
      for (const [fileName, expected] of [...published, ['llms.txt'], [prefix + 'index.json'], [prefix + 'SHA256SUMS']]) {
        const source = readFileSync(entry(fileName));
        const digest = createHash('sha256').update(source).digest('hex');
        if (expected && digest !== expected) this.error('Study checksum mismatch for ' + fileName);
        if (!Object.hasOwn(bundle, fileName)) this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [publicStudies()],
  build: {
    rollupOptions: {
      input: { index: entry('./index.html'), atlas: entry('./atlas/index.html'), ...samples },
      output: {
        assetFileNames(asset) {
          return asset.originalFileNames.find(file => published.has(file)) ?? 'assets/[name]-[hash][extname]';
        },
      },
    },
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 650,
  },
});
