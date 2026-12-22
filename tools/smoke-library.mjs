import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chapters } from '../studio/library.js';

async function layout(page) {
  const [language, width, actual] = await page.evaluate(() => [
    document.documentElement.lang, innerWidth, document.documentElement.scrollWidth,
  ]);
  assert.equal(language, 'en');
  assert(actual <= width + 1, 'Page overflows at ' + width + 'px on ' + page.url());
}

async function textDownload(page, selector) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
  assert.match(download.suggestedFilename(), /\.txt$/);
  return readFile(await download.path(), 'utf8');
}

async function home(page, base, mobile) {
  await page.goto(base.href);
  await layout(page);
  if (!mobile) {
    const passes = new Set();
    for (const study of await page.locator('[data-study]').all()) {
      await study.click();
      for (const mode of await page.locator('[data-mode]').all()) {
        await mode.click();
        await page.waitForFunction(() => {
          const img = document.getElementById('render');
          return img.complete && img.naturalWidth && !img.classList.contains('fading');
        });
        passes.add(await page.locator('#render').getAttribute('src'));
      }
    }
    assert.equal(passes.size, 15, 'Five demonstrations should have three different passes each');
  }
  await page.click('header .open-brief');
  assert(await page.locator('#save').isDisabled());
  await page.fill('#idea', 'Loaded skiff and a paddle stroke on water. <b>LOCAL_TEST</b>');
  assert(await page.locator('#suggestions a[href$="=skiff"]').count());
  await page.selectOption('#engine', 'Blender');
  const instruction = await page.inputValue('#instruction');
  assert(instruction.includes('Cycles') && instruction.includes('LOCAL_TEST'));
  await layout(page);
  if (!mobile) {
    const text = await textDownload(page, '#save');
    assert(text.startsWith(instruction) && text.includes('skiff.glb'));
    await page.click('#print');
    await page.locator('#print-brief').waitFor({ state: 'attached' });
    assert.equal(await page.locator('#print-brief article').count(), 4);
    assert.equal(await page.locator('#print-brief b').count(), 0);
    assert(await page.locator('#print-brief img').evaluateAll(imgs =>
      imgs.length > 1 && imgs.every(img => img.naturalWidth > 0)));
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    assert.equal(await page.locator('#print-brief').count(), 0);
  }
  await page.keyboard.press('Escape');
  assert(!await page.locator('#brief').isVisible());
}

async function library(page, base, mobile) {
  await page.goto(new URL('atlas/?study=hull', base).href);
  await layout(page);
  assert.equal(await page.locator('#results a').count(), chapters.length);
  assert.equal(await page.locator('#extras a[href$="model=atlas"]').count(), 1);
  if (!mobile) {
    const notes = await textDownload(page, '#extras a[download$=".txt"]');
    assert(notes.includes('study=hull') && notes.includes('Atlas'));
    // Walk through the actual reader in film order, including wrapping at the end.
    await page.click('#previous');
    for (const study of chapters) {
      assert.equal(new URL(page.url()).searchParams.get('study'), study.id);
      assert.equal(await page.textContent('#title'), study.title);
      assert.equal(await page.textContent('#check'), study.reject);
      const media = study.assets.filter(file => !file.endsWith('.glb'));
      const controls = await page.locator('#strip button').all();
      assert.equal(controls.length, media.length);
      for (const [i, file] of media.entries()) {
        await controls[i].click();
        if (file.endsWith('.mp4')) {
          const video = page.locator('#screen video');
          assert((await video.getAttribute('src')).endsWith(file));
          if (await video.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.42E01E"'))) {
            await page.waitForFunction(() => document.querySelector('#screen video').readyState >= 2);
            await video.evaluate(v => v.pause());
          }
        } else {
          const image = page.locator('#screen img');
          await image.evaluate(img => img.decode());
          assert((await image.getAttribute('src')).endsWith(file));
        }
      }
      await page.click('#next');
    }
    assert.equal(new URL(page.url()).searchParams.get('study'), chapters[0].id);
  }
  await page.fill('#search', 'unfamiliarword');
  assert(await page.locator('#empty').isVisible());
  await page.fill('#search', 'skiff');
  await page.click('#results a[href$="=skiff"]');
  assert.equal(await page.locator('#extras a[href$="model=skiff"]').count(), 1);
  await page.goBack();
  assert.equal(await page.textContent('#title'), chapters[mobile ? 1 : 0].title);
}

async function comparisons(page, base) {
  await page.goto(new URL('studio/atlas/compare.html?shot=meridian', base).href);
  assert.match(await page.textContent('#counter'), /Meridian/);
  const choices = await page.locator('#nav button').all();
  assert.equal(choices.length, 7);
  for (const button of choices) {
    await button.click();
    await page.locator('#screen img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
  }
  await page.locator('#sweep').press('Home');
  assert.equal(await page.inputValue('#sweep'), '0');
  await page.click('#pair');
  assert(await page.locator('#screen.pair').isVisible());
  await layout(page);
}

async function map(page, base) {
  await page.goto(new URL('map/', base).href);
  const parts = await page.locator('#stage button').count();
  assert(parts > 60);
  assert.equal(await page.locator('#jump optgroup option').count(), parts);
  assert.equal(await page.locator('#plist button').count(), parts);
  for (const key of ['phys', 'costume', 'astra', 'form', 'world', 'motioneye']) {
    await page.selectOption('#jump', key);
    assert(await page.locator('#n-' + key + '.me').count());
    assert((await page.textContent('#d-prompt')).trim().length > 35);
    assert.match(await page.textContent('#d-pin'), /PINNED/);
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#jump'), '');
  await page.selectOption('#jump', 'scout');
  await page.click('#dismiss');
  assert.equal(await page.inputValue('#jump'), '');
  await page.click('#t-prompts');
  assert(await page.locator('#plist').isVisible());
  await layout(page);
}

export async function testLibrary(browser, base) {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? {width: 360, height: 760} : {width: 1280, height: 840},
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 150)) });
    page.on('request', req => {
      const url = req.url();
      if (/^https?:/.test(url) && (!url.startsWith(base.href) || url.includes('LOCAL_TEST'))) {
        errors.push('Unexpected request during local study selection');
      }
    });
    await page.addInitScript(() => { window.print = () => {} });
    try {
      await home(page, base, mobile);
      await library(page, base, mobile);
      await comparisons(page, base);
      await map(page, base);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('PASS brief, study library, exports, seven comparisons and team map on desktop and phone');
}
