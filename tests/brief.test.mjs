import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync,
  symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { PerspectiveCamera } from 'three';
import { createBrief, deriveSlug, parseBrief } from '../tools/brief-project.mjs';
import { createSubject } from '../templates/scene/geometry.js';
import { defaultView } from '../templates/scene/lighting.js';
import { createMaterials } from '../templates/scene/materials.js';
import { DURATION, pose } from '../templates/scene/motion.js';
import { inspect } from '../templates/scene/qa.js';

const source = fileURLToPath(new URL('../', import.meta.url));
const files = [
  'BRIEF.md', 'CREDITS.md', 'DECISIONS.md', 'PROMPTS.md', 'QA.md', 'REFERENCES.md', 'geometry.js', 'index.html', 'lighting.js', 'main.js',
  'materials.js', 'motion.js', 'qa.js', 'stage.js', 'style.css',
];

function fixture(t, omit) {
  const root = mkdtempSync(join(tmpdir(), 'astra-brief-'));
  // Both the test links and their targets live inside this one new directory.
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const template = join(root, 'templates', 'scene');
  mkdirSync(template, { recursive: true });
  for (const name of files) {
    if (name !== omit) copyFileSync(join(source, 'templates', 'scene', name), join(template, name));
  }
  mkdirSync(join(root, 'studio', 'atlas'), { recursive: true });
  for (const file of ['studio/library.js', 'studio/atlas/index.json']) {
    copyFileSync(join(source, file), join(root, file));
  }
  mkdirSync(join(root, 'tools'));
  for (const name of ['studio.mjs', 'brief-project.mjs', 'brief-doctor.mjs']) {
    copyFileSync(join(source, 'tools', name), join(root, 'tools', name));
  }
  return root;
}

function invoke(root, args, env = process.env) {
  return spawnSync(process.execPath, [join(root, 'tools', 'studio.mjs'), ...args], {
    encoding: 'utf8', cwd: join(root, 'tools'), windowsHide: true, env, timeout: 10000,
  });
}

test('a new brief links to the matched evidence and keeps user placeholders literal', t => {
  const root = fixture(t);
  const idea = 'A skiff, paddle stroke and wake. Preserve __STUDIES__.';
  const result = invoke(root, ['brief', idea, '--slug', 'waterline']);
  assert.equal(result.status, 0, result.stderr);
  const text = readFileSync(join(root, 'work', 'waterline', 'BRIEF.md'), 'utf8');
  assert(text.includes('    ' + idea));
  assert(text.includes('../../studio/atlas/README.md#skiff'));
  assert(text.includes('../../studio/atlas/README.md#stroke'));
  assert(text.includes('../../studio/atlas/frames/'));
  assert.equal(text.split('__STUDIES__').length, 2);
});

test('automatic names normalize accents, Cyrillic, separators and long input', () => {
  assert.equal(deriveSlug('  Café   Étude / 02 '), 'cafe-etude-02');
  // Uppercase SHA, IO, soft sign and Ukrainian letters use distinct transliterations.
  const letters = String.fromCodePoint(0x0428, 0x0451, 0x043B, 0x044C, 32, 0x0491, 0x0454, 0x0456, 0x0457);
  assert.equal(deriveSlug(letters), 'shyol-gyeiyi');
  assert.match(deriveSlug('a-'.repeat(100)), /^a(?:-a){23}$/);
});

test('unsupported scripts and reserved names receive stable fallback IDs', () => {
  assert.match(deriveSlug('灯台'), /^scene-[a-f0-9]{10}$/);
  assert.equal(deriveSlug('灯台'), deriveSlug('灯台'));
  assert.notEqual(deriveSlug('灯台'), deriveSlug('時計'));
  assert.match(deriveSlug('AUX'), /^scene-[a-f0-9]{10}$/);
  assert.equal(parseBrief(['時計', '--slug', 'blue-dial']).slug, 'blue-dial');
});

test('nonportable paths and device names are rejected before any write', t => {
  const root = fixture(t);
  for (const slug of [
    '', '..', '../escape', 'a/b', 'a\\b', 'a%2fb', '/absolute', 'file.js', 'd:drive',
    'a--b', 'a-', '-b', 'a b', 'one\n', 'UPPER', 'aux', 'con', 'com1', 'lpt0',
    'nul', 'prn', '☂', 'a'.repeat(49),
  ]) {
    assert.throws(() => createBrief(root, ['Study', '--slug', slug]), /slug/);
  }
  assert.equal(existsSync(join(root, 'work')), false);
});

test('invalid arguments cannot create a partial work directory', t => {
  const root = fixture(t);
  for (const args of [
    [], ['  '], ['text\u0000more'], ['--slug', 'one'], ['one', 'two'], ['one', '--slug'],
    ['one', '--out', 'elsewhere'], ['one', '--slug=a', '--slug=b'],
  ]) assert.throws(() => createBrief(root, args));
  assert.equal(existsSync(join(root, 'work')), false);
});

test('the CLI resolves its own root and keeps a multiline prompt inert', t => {
  const root = fixture(t);
  const idea = 'A blue watch — 時計\n```\n<script>run()</script>\n$& __SLUG__';
  writeFileSync(join(root, 'templates', 'scene', 'scratch.local'), 'unrelated');
  const result = invoke(root, ['brief', idea, '--slug', 'blue-watch']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /calibration scene/);
  assert.ok(!result.stdout.includes(root));
  const folder = join(root, 'work', 'blue-watch');
  assert.deepEqual(readdirSync(folder).sort(), files);
  for (const name of files) {
    const text = readFileSync(join(folder, name), 'utf8');
    if (name === 'BRIEF.md') {
      assert.ok(text.includes(idea.split('\n').map(line => '    ' + line).join('\n')));
      assert.match(text, /work\/blue-watch\/\?t=0&ui=0&pass=final/);
    } else {
      assert.equal(text, readFileSync(join(source, 'templates/scene', name), 'utf8'));
    }
  }
});

test('an empty folder, an occupied file and a previous project are never replaced', t => {
  const root = fixture(t);
  const folder = join(root, createBrief(root, ['First', '--slug', 'demo']));
  const artistFile = join(folder, 'geometry.js');
  writeFileSync(artistFile, 'artist edit');
  mkdirSync(join(root, 'work', 'empty'));
  writeFileSync(join(root, 'work', 'taken'), 'original');
  for (const slug of ['empty', 'taken', 'demo']) {
    assert.throws(() => createBrief(root, ['New', '--slug', slug]), /already exists/);
  }
  assert.equal(readFileSync(artistFile, 'utf8'), 'artist edit');
  assert.equal(readFileSync(join(root, 'work', 'taken'), 'utf8'), 'original');
  assert.deepEqual(readdirSync(join(root, 'work', 'empty')), []);
});

test('two competing writers cannot mix scene files or claim the same folder', async t => {
  const root = fixture(t);
  const run = promisify(execFile);
  const ideas = ['Copper sundial', 'Enamel compass'];
  const attempts = await Promise.allSettled(ideas.map(idea => run(process.execPath, [
    join(root, 'tools', 'studio.mjs'), 'brief', idea, '--slug', 'dial',
  ], { cwd: root, timeout: 10000, windowsHide: true })));
  const winner = attempts.findIndex(item => item.status === 'fulfilled');
  assert.notEqual(winner, -1);
  const loser = attempts[1 - winner];
  assert.equal(loser.status, 'rejected');
  assert.match(loser.reason.stderr, /already exists/);
  const destination = join(root, 'work', 'dial');
  const brief = readFileSync(join(destination, 'BRIEF.md'), 'utf8');
  assert.ok(brief.includes(ideas[winner]));
  assert.ok(!brief.includes(ideas[1 - winner]));
  assert.deepEqual(readdirSync(destination).sort(), files);
});

test('a redirected work directory cannot redirect output', t => {
  const root = fixture(t);
  const target = join(root, 'other');
  mkdirSync(target);
  symlinkSync(target, join(root, 'work'), 'junction');
  assert.throws(() => createBrief(root, ['Study']), /directory/);
  assert.deepEqual(readdirSync(target), []);
});

test('a file where the work directory should be is preserved', t => {
  const root = fixture(t);
  const work = join(root, 'work');
  writeFileSync(work, 'keep me');
  assert.throws(() => createBrief(root, ['Study']), /directory/);
  assert.equal(readFileSync(work, 'utf8'), 'keep me');
});

test('the final path cannot be a link, even to an empty folder', t => {
  const root = fixture(t);
  const target = join(root, 'empty');
  mkdirSync(target);
  mkdirSync(join(root, 'work'));
  symlinkSync(target, join(root, 'work', 'demo'), 'junction');
  assert.throws(() => createBrief(root, ['Demo']), /already exists/);
  assert.deepEqual(readdirSync(target), []);
});

test('a template file cannot point at another file through a link', t => {
  const root = fixture(t, 'materials.js');
  const original = join(root, 'unrelated');
  writeFileSync(original, 'unrelated');
  try {
    symlinkSync(original, join(root, 'templates', 'scene', 'materials.js'), 'file');
  } catch (error) {
    if (process.platform === 'win32' && error.code === 'EPERM') return t.skip('File symlink privilege unavailable');
    throw error;
  }
  assert.throws(() => createBrief(root, ['Study']), /unsafe scene template/);
  assert.equal(existsSync(join(root, 'work')), false);
});

test('template errors stop before any project folder is created', t => {
  const root = fixture(t, 'qa.js');
  assert.throws(() => createBrief(root, ['Demo']), /template/);
  const target = join(root, 'elsewhere');
  mkdirSync(target);
  symlinkSync(target, join(root, 'templates', 'scene', 'qa.js'), 'junction');
  assert.throws(() => createBrief(root, ['Demo']), /template/);
  assert.equal(existsSync(join(root, 'work')), false);
});

test('a custom brief template cannot silently discard the scene idea', t => {
  const root = fixture(t);
  writeFileSync(join(root, 'templates', 'scene', 'BRIEF.md'), '# __SLUG__');
  assert.throws(() => createBrief(root, ['Study']), /__IDEA__/);
  assert.equal(existsSync(join(root, 'work')), false);
});

test('doctor reports missing tools without installing or creating files', t => {
  const root = fixture(t);
  const before = readdirSync(root, { recursive: true }).sort();
  const result = invoke(root, ['doctor', '--json'], {
    ...process.env, PATH: '', npm_execpath: '', ASTRA_CHROME: 'relative-file',
  });
  assert.equal(result.status, 1, result.stderr);
  const { checks, ok } = JSON.parse(result.stdout);
  assert.equal(ok, false);
  assert.equal(checks.find(row => row.name === 'Three.js').available, false);
  assert.equal(checks.find(row => row.name === 'Chrome / Chromium').available, false);
  assert.ok(!result.stdout.includes(root));
  assert.deepEqual(readdirSync(root, { recursive: true }).sort(), before);
});

function calibration() {
  const subject = createSubject(createMaterials());
  const { target, eye, fov } = defaultView();
  const camera = new PerspectiveCamera(fov, 16 / 9, .01, 8);
  camera.position.copy(eye);
  camera.lookAt(target);
  return { subject, camera };
}

test('the sample is in frame at real scale throughout its complete cycle', () => {
  const scene = calibration();
  for (let step = 0; step < 32; step++) {
    pose(scene.subject, DURATION * step / 32);
    const qa = inspect(scene);
    assert.equal(qa.ok, true);
    assert.equal(qa.footMM, 0);
    assert.deepEqual(qa.dimensionsMM.slice(0, 2), [226, 287]);
    assert.ok(qa.triangles > 1000 && qa.triangles < 100000);
  }
});

test('scrubbing out of order and wrapping restores every moving pivot', () => {
  const { subject } = calibration();
  function matrices(time) {
    pose(subject, time);
    subject.updateMatrixWorld(true);
    return ['Cradle', 'Bearing', 'Rotor'].map(name => subject.getObjectByName(name).matrixWorld.toArray());
  }
  const start = matrices(0);
  const other = matrices(1.125);
  for (let i = 0; i < start.length; i++) assert.notDeepEqual(other[i], start[i]);
  assert.deepEqual(matrices(DURATION), start);
  assert.deepEqual(matrices(1.125), other);
  assert.deepEqual(matrices(0), start);
});

test('preflight flags a floating object, a buried foot and camera clipping', () => {
  const scene = calibration();
  pose(scene.subject, 0);
  for (const height of [.002, -.002]) {
    scene.subject.position.y = height;
    const qa = inspect(scene);
    assert.equal(qa.grounded, false);
    assert.equal(qa.ok, false);
  }
  scene.subject.position.set(2, 0, 0);
  assert.equal(inspect(scene).inFrame, false);
});
