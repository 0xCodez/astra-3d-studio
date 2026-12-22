import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chapters, selectChapters } from '../studio/library.js';
import { instruction } from '../studio/instruction.js';
import { briefText } from '../studio/handout.js';
import { catalogue } from '../tools/study.mjs';

const root = new URL('../', import.meta.url);
const library = new URL('studio/atlas/', root);
const read = path => readFileSync(new URL(path, library), 'utf8');
const ids = (text, limit) => selectChapters(text, limit).map(chapter => chapter.id);
function study(...args) {
  return spawnSync(process.execPath, [fileURLToPath(new URL('tools/study.mjs', root)), ...args], {
    cwd: fileURLToPath(library), encoding: 'utf8', timeout: 15000,
  });
}

test('film studies cover every published still, model and excerpt with a verified checksum', () => {
  assert.equal(chapters.length, 15);
  assert.equal(new Set(chapters.map(c => c.id)).size, chapters.length);
  assert.deepEqual(new Set(chapters.map(c => c.work)), new Set(['Skyfleet', 'Jade Passage', 'Twenty Worlds']));
  const assets = new Set(chapters.flatMap(c => c.assets));
  for (const [type, count] of [['jpg', 34], ['mp4', 3], ['glb', 2]]) {
    assert.equal([...assets].filter(asset => asset.endsWith('.' + type)).length, count, type);
  }
  assets.add('Astra-Field-Guide.pdf');
  assets.add('compare.html');
  for (const line of read('SHA256SUMS').trim().split(/\r?\n/)) {
    assert.match(line, /^[a-f0-9]{64}  [a-zA-Z0-9/_-]+\.[a-z0-9]+$/);
    const [hash, name] = line.split('  ');
    assert(assets.delete(name), 'Unexpected or duplicate file ' + name);
    const bytes = readFileSync(new URL(name, library));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, name);
  }
  assert.deepEqual([...assets], []);
});

test('each lesson supplies evidence, a decision and a test with working local code references', () => {
  for (const c of chapters) {
    assert.match(c.id, /^[a-z]+$/);
    assert(c.assets[0].endsWith('.jpg'));
    for (const key of ['title', 'shot', 'compare', 'observe', 'build', 'reject', 'search']) {
      assert(c[key]?.trim(), c.id + ' needs ' + key);
    }
    assert(c.references.length && c.terms.length);
    for (const r of c.references) {
      assert(r.label.trim());
      const url = new URL(r.url);
      assert.equal(url.protocol, 'https:');
      assert.equal(url.username + url.password, '');
    }
    for (const item of c.code) {
      assert.match(item.file, /^lab\/[a-z_]+\.py$/);
      assert.match(item.function, /^[a-z_]+$/);
      assert(read(item.file).includes('def ' + item.function + '('), c.id + ' ' + item.function);
    }
  }
});

test('the CLI and browser choose complementary studies and preserve exact ID selections', () => {
  assert.deepEqual(ids('water, fields, mountains').sort(), ['field', 'ice', 'surf']);
  const boat = 'A loaded wooden skiff in the river. One paddle stroke.';
  assert(ids(boat).includes('stroke'));
  assert(ids(boat).includes('skiff'));
  assert.deepEqual(ids('Aureole', 1), ['lagoon']);
  assert.deepEqual(ids('Atlas', 1), ['hull']);
  assert.deepEqual(ids('unfamiliarword'), []);
  const matches = study(boat, '--json');
  assert.equal(matches.status, 0, matches.stderr);
  assert.deepEqual(JSON.parse(matches.stdout).map(c => c.id), ids(boat));
  const exact = study('--id', 'skiff,stroke,skiff', '--json');
  assert.equal(exact.status, 0, exact.stderr);
  assert.deepEqual(JSON.parse(exact.stdout).map(c => c.id), ['skiff', 'stroke']);
  for (const args of [['--id', 'bogus'], ['--id', 'ice', 'river'], ['water', '--limit', '0'],
    ['hull', '--pdf'], ['--id', 'hull', '--out', '../invalid']]) {
    assert.equal(study(...args).status, 1, args.join(' '));
  }
});

test('the checked-in catalogue and portable handbook match the study index', () => {
  assert.equal(catalogue(), read('README.md'));
  const generated = study('--handbook');
  assert.equal(generated.status, 0, generated.stderr);
  assert.equal(generated.stdout, read('../../llms.txt'));
  for (const c of chapters) {
    assert(generated.stdout.includes('atlas/?study=' + c.id));
    assert(generated.stdout.includes(c.reject));
  }
});

test('all three engine instructions quote the original idea and export the same evidence', () => {
  const idea = 'A wooden skiff and a paddle stroke.\n<b>private</b> $&';
  for (const [engine, hint] of [['Three.js', '__frameReady'], ['Blender', 'Cycles'], ['Unreal Engine', 'Sequencer']]) {
    const directions = instruction(idea, engine);
    assert(directions.includes(hint));
    assert(directions.includes('> <b>private</b> $&'));
    const result = briefText(idea, directions);
    assert(result.startsWith(directions));
    assert(result.includes('skiff.glb'));
    for (const c of selectChapters(idea)) {
      assert(result.includes(c.reject));
      assert(result.includes(c.references[0].url));
      assert(result.includes(c.assets[0]));
    }
    for (const line of result.split('\n')) if (/https:/.test(line)) assert(!line.includes('private'));
  }
});
