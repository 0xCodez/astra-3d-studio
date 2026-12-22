import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { launchOptions } from './capture-browser.mjs';
import { openSite } from './smoke-server.mjs';
import { changed, difference, frame, layout } from './smoke-frames.mjs';
import { testLibrary } from './smoke-library.mjs';
import { inspect } from './smoke-models.mjs';

const desktop = { width: 768, height: 432 };
const phone = { width: 360, height: 640 };
const now = () => performance.now() / 1000;
const elapsed = start => (now() - start).toFixed(1) + 's';

async function press(page, selector, value = true) {
  const button = page.locator(selector);
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'), String(value), selector);
}

async function passes(page, original, disabled) {
  await press(page, '[data-pass=clay]');
  const clay = changed(original, await frame(page, 'clay'));
  assert(await page.locator(disabled).isDisabled(), disabled + ' should be disabled in clay');
  await press(page, '[data-pass=wire]');
  const wire = changed(original, await frame(page, 'wire'));
  changed(clay, wire);
}

async function physics(page, original) {
  await press(page, '#sound');
  await page.locator('#ring').click();
  await page.waitForFunction(() => window.__bell.getState().strikes > 0);
  assert.match(await page.locator('#hits').textContent(), /^[1-9]\d* strikes?/);
  assert.equal(await page.evaluate(() => window.__bell.getState().audio), 'muted');
  await page.keyboard.press('r');
  assert.equal(await page.locator('#hits').textContent(), '0 strikes');
  await press(page, '#inside');
  changed(original, await frame(page, 'cutaway'), .15);
  await press(page, '#sound', false);
}

async function light(page, original) {
  await press(page, '#power', false);
  const dark = changed(original, await frame(page, 'lamp off'));
  await press(page, '[data-room=day]');
  const daylight = changed(dark, await frame(page, 'daylight'));
  await page.locator('#roughness').press('End');
  assert.equal(await page.locator('#value').textContent(), '1.00');
  const matte = changed(daylight, await frame(page, 'rough bronze'), .02);
  await passes(page, matte, '#power');
}

async function flags(page, original) {
  const slider = page.locator('#wind');
  await slider.press('Home');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'Calm');
  const still = changed(original, await frame(page, 'calm'), .1);
  await page.locator('#play').click();
  assert.equal(await page.locator('#play').getAttribute('aria-label'), 'Pause motion');
  const blowing = await frame(page, 'wind');
  changed(still, blowing, .1);
  changed(blowing, await frame(page, 'later wind'), .02);
  await page.locator('#play').click();
  assert.equal(await page.locator('#play').getAttribute('aria-label'), 'Play motion');
  const held = await frame(page, 'held');
  await press(page, '[data-house=bridge]');
  const bridge = changed(held, await frame(page, 'Bridge'));
  await passes(page, bridge, '[data-house=bridge]');
}

async function touch(page, name) {
  const full = await frame(page, name + ' mobile');
  await layout(page);
  const selector = { physics: '#inside', flags: '[data-view=loops]' }[name] ?? '#detail';
  await page.locator(selector).tap();
  assert.equal(await page.locator(selector).getAttribute('aria-pressed'), 'true');
  changed(full, await frame(page, name + ' mobile detail'), .1);
  await layout(page);
  // ResizeObserver may replace the buffer one frame after the viewport
  // changes. Wait for the new drawing size before reading the rotated view.
  const rotated = { width: phone.height, height: phone.width };
  await page.setViewportSize(rotated);
  await page.waitForFunction(({ width, height }) => {
    const canvas = document.querySelector('canvas');
    return canvas.width === width && canvas.height === height;
  }, rotated);
  await frame(page, name + ' landscape');
  await layout(page);
}

async function example(browser, base, name, test) {
  const start = now();
  const url = new URL('examples/' + name + '/', base);
  const responses = [];
  const options = { reducedMotion: 'reduce', deviceScaleFactor: 1 };
  const fault = Promise.withResolvers();
  const fail = message => fault.reject(new Error(name + ' — ' + message));
  async function visit(mobile) {
    const page = await browser.newPage({ ...options, viewport: mobile ? phone : desktop,
      isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(90_000);
    page.on('pageerror', error => fail(error.stack ?? error.message));
    page.on('crash', () => fail('Browser crashed'));
    page.on('console', msg => {
      if (msg.type() === 'error' || /GL_INVALID|GL_OUT_OF_MEMORY|context lost|shader error|VALIDATE_STATUS/i.test(msg.text())) {
        fail(msg.text());
      }
    });
    page.on('requestfailed', request => fail(request.url() + ' ' + request.failure()?.errorText));
    page.on('response', response => {
      const asset = new URL(response.url());
      if (response.status() >= 400) fail(response.status() + ' ' + asset.href);
      if (asset.protocol.startsWith('http') && !asset.href.startsWith(base.href)) fail('Outside site ' + asset.href);
      if (asset.pathname.endsWith('.glb')) responses.push(response);
    });
    return page;
  }

  async function exercise() {
    const page = await visit(false);
    try {
      await page.goto(url.href, { waitUntil: 'domcontentloaded' });
      const full = await frame(page, name);
      await layout(page);
      await test(page, full, responses);
      // Check a direct capture link separately, with no dependency on UI state.
      const params = {
        physics: 't=0.595&pass=wire',
        flags: 't=1&pass=final&view=detail&wind=85&house=compass',
        light: 't=4&pass=final&view=foot&room=day&roughness=0.8',
        inspection: 't=2&model=hall&view=detail&pass=clay',
      };
      await page.goto(url.href + '?ui=0&' + params[name], { waitUntil: 'domcontentloaded' });
      const clean = changed(full, await frame(page, name + ' capture'));
      await layout(page, true);
      assert(difference(clean, await frame(page, 'same timestamp')) < .05, name + ' capture kept moving');
      if (name === 'physics') {
        // The bell uses URL-only render passes. Hold time and framing fixed.
        const passes = [clean];
        for (const pass of ['clay', 'final']) {
          await page.goto(url.href + '?ui=0&t=0.595&pass=' + pass, { waitUntil: 'domcontentloaded' });
          const current = await frame(page, 'bell ' + pass);
          for (const prior of passes) changed(prior, current);
          passes.push(current);
          const bell = await page.evaluate(() => window.__bell.getState());
          assert.equal(bell.step, 286);
          assert.equal(bell.strikes, 1);
        }
      } else if (name === 'flags') {
        await page.reload({ waitUntil: 'domcontentloaded' });
        const repeat = await frame(page, 'reloaded flags');
        assert(difference(clean, repeat) < .1, 'Sampled flags changed on reload');
      }
      if (name === 'inspection') assert.equal(await page.locator('h1').textContent(), 'Brass gallery');
      if (name === 'physics') console.log(full.renderer);
    } finally {
      await page.close();
    }
    const mobile = await visit(true);
    try {
      await mobile.goto(url.href, { waitUntil: 'domcontentloaded' });
      await touch(mobile, name);
    } finally {
      await mobile.close();
    }
  }
  await Promise.race([exercise(), fault.promise]);
  console.log('PASS', name, 'controls, capture, touch and rotation', elapsed(start));
}

const start = now();
const site = await openSite();
try {
  console.log('Testing', site.base.href);
  const browser = await chromium.launch(await launchOptions());
  try {
    await testLibrary(browser, site.base);
    for (const [name, test] of Object.entries({ physics, light, flags, inspection: inspect })) {
      await example(browser, site.base, name, test);
    }
    console.log('PASS 4 examples, 4 GLBs and 54 exported materials in', elapsed(start));
  } finally {
    await browser.close();
  }
} finally {
  await site.close();
}
