import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check } from '../tools/check.mjs';
import { checkGLB, checkJPEG, models } from '../tools/check-assets.mjs';
import { checkLinks } from '../tools/check-links.mjs';

const source = fileURLToPath(new URL('../', import.meta.url));

function temporary(t) {
  const root = mkdtempSync(join(tmpdir(), 'astra-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('a source copy without Git or dependencies passes from another working directory', t => {
  const root = temporary(t);
  const excluded = new Set(['.git', 'work', 'renders', 'dist', 'node_modules']);
  cpSync(source, root, { recursive: true, filter: path => !excluded.has(basename(path)) });
  const run = () => spawnSync(process.execPath, [join(root, 'tools', 'check.mjs')], {
    cwd: join(root, 'docs'), env: { ...process.env, PATH: '', NODE_PATH: '' }, encoding: 'utf8', timeout: 10000,
  });
  const pass = run();
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /PASS .*31 gallery images, 4 examples and 4 GLBs/);
  writeFileSync(join(root, 'gallery', 'flags', 'hero.jpg'), 'bad');
  writeFileSync(join(root, 'templates', 'scene', 'BRIEF.md'), 'missing placeholder');
  const fail = run();
  assert.equal(fail.status, 1);
  assert.match(fail.stderr, /gallery\/flags\/hero.jpg .*JPEG/);
  assert.match(fail.stderr, /templates\/scene\/BRIEF.md .*__IDEA__/);
  assert.ok(!fail.stderr.includes(root));
});

test('local checks cover URL assets, nested routes, Markdown references and section anchors', () => {
  const documents = new Map([
    ['docs/read.md', [
      '[still]: <../gallery/a b.jpg> "photo"',
      '[demo](../examples/demo/?t=2#viewer)',
      '[local](#the-quick-start) [again](#the-quick-start-1)',
      '## The \x60quick\x60 start', '## The quick start',
      '[external](https://example.org/missing) \x60[code](missing)\x60',
      '~~~sh', '[sample](missing)', '~~~',
      '<!-- [comment](missing) -->',
    ].join('\n')],
    ['examples/demo/index.html', '<div id="viewer"><img src="/gallery/a%20b.jpg"><script src="./main.js"></script></div>'],
    ['examples/demo/main.js', 'import model ' + 'from ' + '"./model.glb?url"'],
    ['examples/demo/style.css', 'a { background: url("../../gallery/a%20b.jpg") }'],
  ]);
  const files = new Set([...documents.keys(), 'gallery/a b.jpg', 'examples/demo/model.glb']);
  const errors = [];
  assert.equal(checkLinks(files, documents, errors), 8);
  assert.deepEqual(errors, []);
});

test('broken links report file and line, including case drift and encoded traversal', () => {
  const files = new Map([
    ['docs/read.md', '# Start\n[bad](#unknown)\n[wrong](Read.md)\n[escape](%2E%2E/../secret)\n[encoded](%zz)'],
    ['index.html', '<a href="docs/">docs</a>'],
    ['examples/demo.js', 'import(' + '"./gone.js")\nnew URL("./gone.png", import.meta.url)'],
  ]);
  const errors = [];
  checkLinks(new Set(files.keys()), files, errors);
  assert.deepEqual(errors, [
    'docs/read.md:2 missing anchor "docs/read.md#unknown"',
    'docs/read.md:3 missing local target "docs/Read.md"',
    'docs/read.md:4 link leaves the repository',
    'docs/read.md:5 invalid URL encoding in local link',
    'index.html:1 missing local target "docs/index.html"',
    'examples/demo.js:1 missing local target "examples/gone.js"',
    'examples/demo.js:2 missing local target "examples/gone.png"',
  ]);
});

test('private path and token findings omit the matched values and ignore generated folders', t => {
  const root = temporary(t);
  const home = '/' + 'Users/Alice/private';
  const windows = 'C:' + '\\Users\\Alice\\code';
  const credential = 'ghp_' + 'x'.repeat(36);
  writeFileSync(join(root, 'private.md'), ['[bad](' + home + ')', windows, '[key](' + credential + ')', 'GITHUB_TOKEN=' + 'k'.repeat(36)].join('\n'));
  writeFileSync(join(root, 'public.md'), '/Users/Shared/Epic Games\n/absolute/path/to/tool\n/Users/<name>/bin\n/home/username/tools');
  writeFileSync(join(root, '.env.local'), 'sensitive');
  writeFileSync(join(root, '.env.example'), 'API_KEY=your-api-key-here');
  for (const name of ['.git', 'node_modules', 'work', 'renders', 'dist']) {
    mkdirSync(join(root, name));
    writeFileSync(join(root, name, 'ignore.md'), credential);
  }
  symlinkSync(join(root, 'work'), join(root, 'alias'), 'junction');
  const { errors } = check(root);
  const report = errors.join('\n');
  assert.match(report, /private.md:1 .*path/);
  assert.match(report, /private.md:2 .*path/);
  assert.match(report, /private.md:3 .*credential/);
  assert.match(report, /private.md:4 .*credential/);
  assert.match(report, /\.env.local .*private configuration/);
  assert.match(report, /alias .*symbolic link/);
  assert.doesNotMatch(report, /Alice|ghp_|public.md|ignore.md|env.example/);
  assert.match(report, /gallery\/unreal\/composition.jpg missing required file/);
  assert.match(report, /gallery\/unreal\/wire.jpg missing required file/);
  assert.match(report, /examples\/inspection\/meridian.glb missing required file/);
});

test('a renamed file or a truncated JPEG cannot pass the gallery marker checks', () => {
  const photo = readFileSync(join(source, 'gallery', 'physics', 'motion.jpg'));
  assert.throws(() => checkJPEG(photo.subarray(0, -1)), /JPEG/);
  assert.throws(() => checkJPEG(Buffer.from([255, 216, 255, 218, 0, 2, 42, 255, 217])), /JPEG/);
});

test('GLB validation detects truncated chunks, invalid JSON, external buffers and invalid scene counts', () => {
  const name = 'examples/inspection/gallery.glb';
  const data = readFileSync(join(source, name));
  const validate = bytes => checkGLB(bytes, models[name]);
  assert.throws(() => validate(data.subarray(0, -1)), /header or length/);
  const invalid = Buffer.from(data);
  invalid[20] = 0;
  assert.throws(() => validate(invalid), /JSON/);
  const bin = 20 + data.readUInt32LE(12);
  const mutate = edit => {
    const model = JSON.parse(data.toString('utf8', 20, bin));
    edit(model);
    const json = Buffer.from(JSON.stringify(model));
    const header = Buffer.from(data.subarray(0, 20));
    const aligned = Math.ceil(json.length / 4) * 4;
    header.writeUInt32LE(20 + aligned + data.length - bin, 8);
    header.writeUInt32LE(aligned, 12);
    return Buffer.concat([header, json, Buffer.alloc(aligned - json.length, 32), data.subarray(bin)]);
  };
  assert.throws(() => validate(mutate(model => model.buffers[0].uri = 'other.bin')), /embedded/);
  assert.throws(() => validate(mutate(model => model.accessors[0].count *= 1000)), /bounds/);
  assert.throws(() => validate(mutate(model => model.scenes[0].nodes.length = 0)), /instances/);
  assert.throws(() => validate(mutate(model => model.scenes[0].nodes.push(model.scenes[0].nodes[0]))), /repeated/);
});
