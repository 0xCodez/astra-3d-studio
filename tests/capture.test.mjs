import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseCapture, prepareOutput, routeFor } from '../tools/capture-options.mjs';
import { validateRecord, validateSet } from '../tools/capture-verify.mjs';
import { headlessShell } from '../tools/brief-doctor.mjs';

const script = fileURLToPath(new URL('../tools/capture.mjs', import.meta.url));
const examples = (name, ...args) => parseCapture(['examples/' + name, '--out', '../proof', ...args]);
const images = { final: 'one', clay: 'two', wire: 'three' };

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'astra-render-test-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, 'Studio with spaces');
  const source = join(root, 'work', 'desk');
  mkdirSync(source, { recursive: true });
  writeFileSync(join(source, 'index.html'), 'fixture');
  const prepare = out => prepareOutput(root, parseCapture(['work/desk', '--out', out]));
  return { home, root, source, prepare };
}

test('the default route requests a frozen clean frame, including an explicit zero', () => {
  const request = examples('light', '--time', '0');
  assert.deepEqual(request, { scene: 'examples/light', out: '../proof', time: 0, view: 'full',
    model: null, width: 1280, height: 720 });
  assert.equal(routeFor(request, 'wire'), '/examples/light/?t=0&ui=0&pass=wire&view=full');
});

test('all supported views and four inspection models are explicit', () => {
  for (const [name, view] of [['physics', 'cutaway'], ['flags', 'loops'], ['light', 'foot']]) {
    assert.equal(examples(name, '--view', view).view, view);
    assert.equal(examples(name, '--view=detail').view, 'detail');
  }
  assert.equal(examples('inspection').model, 'lens');
  for (const id of ['lens', 'hall', 'atlas', 'skiff']) {
    const request = examples('inspection', '--model', id);
    assert.equal(request.model, id);
    assert(routeFor(request, 'wire').endsWith('&model=' + id));
  }
  const request = examples('inspection', '--view=detail', '--model', 'hall', '--time', '.625',
    '--width=360', '--height', '780');
  assert.equal(request.height, 780);
  assert.equal(request.width, 360);
  assert.equal(routeFor(request, 'clay'), '/examples/inspection/?t=0.625&ui=0&pass=clay&view=detail&model=hall');
});

test('reject ambiguous scenes, devices, paths, duplicate flags and unsupported angles', () => {
  for (const name of ['work/', 'work/nul', 'work/../desk', 'work/a/b', 'work/%2E%2E',
    'examples/other', 'examples/light?ui=1', 'https://example.test', 'work/a\\b', 'work/TOP']) {
    assert.throws(() => parseCapture([name, '--out', 'proof']));
  }
  assert.throws(() => parseCapture(['work/desk']));
  assert.throws(() => parseCapture(['work/desk', '--out', '../proof', '--view', 'detail']));
  assert.throws(() => examples('flags', '--out', 'elsewhere'));
  assert.throws(() => examples('flags', '--model', 'lens'));
  assert.throws(() => examples('inspection', '--model', 'bad'));
  assert.throws(() => examples('physics', '--view', 'loops'));
  assert.throws(() => examples('light', '--host', 'example.test'));
});

test('reject non-finite samples, clipped bell times and downscaled frame requests', () => {
  for (const time of ['', '-1', 'Infinity', 'NaN', '1.2.3', '0x10', '60.1']) {
    assert.throws(() => examples('physics', '--time', time));
  }
  for (const width of ['-1', '0', '1.5', '2e2', '9000']) {
    assert.throws(() => examples('flags', '--width', width));
  }
  assert.throws(() => examples('flags', '--width', '2000', '--height', '1400'), /smaller/);
});

test('output is exclusive and measurements are written last in the new folder', t => {
  const { home, prepare } = fixture(t);
  const target = join(home, 'New proof');
  const write = prepare('../New proof');
  const other = prepare(target);
  assert.equal(existsSync(target), false);
  write(images, { version: 1 });
  assert.deepEqual(readdirSync(target).sort(), ['clay.png', 'final.png', 'measurements.json', 'wire.png']);
  assert.throws(() => other({ ...images, final: 'replacement' }, {}), /already exists/);
  assert.throws(() => prepare(target), /already exists/);
  assert.equal(readFileSync(join(target, 'final.png'), 'utf8'), 'one');
  assert.equal(readFileSync(join(target, 'measurements.json'), 'utf8'), '{\n  "version": 1\n}\n');
});

test('a prepared path cannot silently switch to a different destination parent', t => {
  const { root, prepare } = fixture(t);
  const target = join(root, 'proofs');
  mkdirSync(target);
  const write = prepare('proofs/first');
  renameSync(target, join(root, 'other'));
  mkdirSync(target);
  assert.throws(() => write(images, {}), /changed/);
  assert.deepEqual(readdirSync(target), []);
});

test('invalid local destinations fail before creating anything', t => {
  const { root, prepare } = fixture(t);
  writeFileSync(join(root, 'proof'), 'untouched');
  for (const out of ['.', '..', 'proof', 'file/../proof', 'nul', 'con.jpg', 'folder/', '.git/proof',
    'node_modules/proof', 'a:b', 'new folder.', '//remote/share', 'missing/new']) {
    assert.throws(() => prepare(out));
  }
  assert.equal(readFileSync(join(root, 'proof'), 'utf8'), 'untouched');
  assert.deepEqual(readdirSync(root).sort(), ['proof', 'work']);
});

test('reject links at the scene, output, and every destination ancestor', t => {
  const { home, root, source, prepare } = fixture(t);
  const link = join(root, 'alias');
  const target = join(home, 'other');
  mkdirSync(join(target, 'inner'), { recursive: true });
  const kind = process.platform === 'win32' ? 'junction' : 'dir';
  symlinkSync(target, link, kind);
  assert.throws(() => prepare('alias'));
  assert.throws(() => prepare('alias/inner/proof'));
  renameSync(source, join(home, 'source'));
  symlinkSync(join(home, 'source'), source, kind);
  assert.throws(() => prepare('proof'));
  assert.deepEqual(readdirSync(join(target, 'inner')), []);
});

test('a matching shell works without a desktop Chromium and stale revisions are ignored', t => {
  const { home } = fixture(t);
  const desktop = join(home, 'chromium-234', 'chrome', 'chrome');
  const shell = revision => join(home, 'chromium_headless_shell-' + revision, 'chrome-headless-shell-linux64');
  const name = process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell';
  function install(revision) {
    const base = shell(revision);
    mkdirSync(base, { recursive: true });
    writeFileSync(join(base, name), '');
    chmodSync(join(base, name), 0o700);
  }
  install(123);
  assert.equal(headlessShell(desktop), undefined);
  install(234);
  assert.equal(headlessShell(desktop), join(shell(234), name));
});

test('the CLI rejects a bad browser override before opening a server or creating the output', t => {
  const { home } = fixture(t);
  const target = join(home, 'unused');
  const result = spawnSync(process.execPath, [script, 'examples/light', '--out', target], {
    env: { ...process.env, ASTRA_CHROME: 'bad-path' }, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ASTRA_CHROME/);
  assert.equal(existsSync(target), false);
});

test('reject empty frames, mismatched dimensions, invalid cameras and failed scene QA', () => {
  const image = Buffer.alloc(33);
  image.write('89504e470d0a1a0a', 'hex');
  image.writeUInt32BE(1280, 16);
  image.writeUInt32BE(720, 20);
  const frame = { ready: true, stats: { visiblePixels: 921600, meanLuma: 32, lumaDeviation: 10 },
    camera: { position: [1,2,3], forward: [0,0,-1], up: [0,1,0], projection: Array(16).fill(1),
      verticalFov: 35, near: .1, far: 10 } };
  const request = examples('light');
  validateRecord(frame, image, request);
  assert.throws(() => validateRecord(frame, image, { ...request, width: 960 }));
  for (const change of [{ ready: false }, { stats: { ...frame.stats, lumaDeviation: 0 } },
    { camera: { ...frame.camera, verticalFov: NaN } }, { sceneQA: { ok: false } }]) {
    assert.throws(() => validateRecord({ ...frame, ...change }, image, request));
  }
});

test('a multi-pass export rejects duplicate images, changed cameras and changed simulation poses', () => {
  const frame = { camera: { verticalFov: 37 }, physics: { seconds: 2 } };
  const passes = Object.fromEntries(Object.keys(images).map(name => [name, { ...frame, sha256: name }]));
  validateSet(passes);
  for (const change of [{ sha256: 'clay' }, { camera: { verticalFov: 38 } }, { physics: { seconds: 3 } }]) {
    assert.throws(() => validateSet({ ...passes, wire: { ...passes.wire, ...change } }));
  }
});
