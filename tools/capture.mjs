import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchOptions } from './capture-browser.mjs';
import { observeCamera, readFrame } from './capture-frame.mjs';
import { PASSES, parseCapture, prepareOutput, routeFor } from './capture-options.mjs';
import { validateRecord, validateSet } from './capture-verify.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const help = `npm run render -- <scene> --out <new-folder> [options]

Scenes   work/<slug>, examples/light, examples/physics, examples/flags, examples/inspection
Size     --width 1280 --height 720
Time     --time 0   (seconds)
Camera   --view full or --view detail on the examples
         light also supports foot, physics cutaway, flags loops
Model    --model lens, hall, atlas or skiff on examples/inspection

Choose a new destination under an existing directory. Example
npm run render -- examples/light --view detail --out "../Lamp detail"`;

async function readPass(browser, base, options, pass) {
  const { width, height } = options;
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: 1, serviceWorkers: 'block', locale: 'en-US',
  });
  const path = routeFor(options, pass);
  const url = base + path;
  const failure = Promise.withResolvers();
  const fail = message => failure.reject(new Error(message));
  try {
    page.on('pageerror', () => fail('The page threw an exception.'));
    page.on('console', entry => { if (entry.type() === 'error') fail('The page reported a console error.'); });
    page.on('response', reply => { if (reply.status() >= 400) fail('An asset returned HTTP ' + reply.status() + '.'); });
    page.on('requestfailed', () => fail('A required asset did not load.'));
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin === base) return route.continue();
      fail('External resources are unavailable during local capture.');
      return route.abort();
    });
    await page.addInitScript(observeCamera);
    const frame = await Promise.race([failure.promise, (async () => {
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__frameReady === true, null, { timeout: 60000 });
      const result = await page.evaluate(readFrame, { ...options, pass });
      if (page.url() !== url) throw Error('The scene changed its route or capture parameters.');
      return result;
    })()]);
    const { image, ...record } = frame;
    const bytes = Buffer.from(image, 'base64');
    validateRecord(record, bytes, options);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    return { bytes, record: { file: pass + '.png', path, sha256, ...record } };
  } catch (error) {
    const message = error.name === 'TimeoutError' ? 'Timed out waiting for the scene and window.__frameReady.' :
      error.message.split('\n')[0].slice(0, 220);
    throw Error(pass + ' failed. ' + message);
  } finally {
    await page.close();
  }
}

async function capture(options) {
  const save = prepareOutput(root, options);
  const settings = launchOptions();
  const { chromium } = await import('playwright');
  const { createServer } = await import('vite');
  const cacheDir = await mkdtemp(join(tmpdir(), 'astra-render-'));
  const { out, ...request } = options;
  const images = {}, passes = {};
  let server, browser;
  try {
    server = await createServer({
      root, cacheDir, configFile: false, envFile: false, publicDir: false, appType: 'mpa', logLevel: 'silent',
      server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    await server.listen();
    const base = 'http://127.0.0.1:' + server.httpServer.address().port;
    browser = await chromium.launch(settings).catch(() => {
      throw Error('Could not start Chromium. Check npm run doctor, ASTRA_CHROME and browser dependencies.');
    });
    for (const pass of PASSES) {
      const { bytes, record } = await readPass(browser, base, request, pass);
      images[pass] = bytes;
      passes[pass] = record;
    }
    validateSet(passes);
    save(images, { version: 1, ...request, browser: browser.version(), passes });
    console.log('Saved final.png, clay.png, wire.png and measurements.json in ' + out);
  } finally {
    try { await browser?.close(); }
    finally {
      try { await server?.close(); }
      finally { await rm(cacheDir, { recursive: true, force: true }); }
    }
  }
}

const args = process.argv.slice(2);
try {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) console.log(help);
  else await capture(parseCapture(args));
} catch (error) {
  console.error(error.code ? 'Local operation failed (' + error.code + '). Check dependencies, permissions and output.' : error.message);
  process.exitCode = 1;
}

