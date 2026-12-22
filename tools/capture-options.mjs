import { lstatSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, parse, resolve, sep } from 'node:path';
import { parseBrief } from './brief-project.mjs';

export const PASSES = ['final', 'clay', 'wire'];
const EXAMPLES = {
  'examples/light': ['full', 'detail', 'foot'],
  'examples/physics': ['full', 'detail', 'cutaway'],
  'examples/flags': ['full', 'detail', 'loops'],
  'examples/inspection': ['full', 'detail'],
};
const OPTIONS = new Set(['out', 'time', 'width', 'height', 'model', 'view']);

export function parseCapture(args) {
  const [scene, ...flags] = args;
  let views = Object.hasOwn(EXAMPLES, scene) ? EXAMPLES[scene] : null;
  if (scene?.startsWith('work/')) {
    // Reuse the folder and device-name rules of npm run brief.
    parseBrief(['scene', '--slug', scene.slice(5)]);
    views = ['full'];
  }
  if (!views) throw Error('Choose work/<slug> or a supported examples/<scene> folder. See --help.');
  const options = {};
  for (let index = 0; index < flags.length; index++) {
    const match = /^--([a-z]+)(?:=(.*))?$/s.exec(flags[index]);
    if (!match || !OPTIONS.has(match[1])) throw Error('Unknown render option. See --help.');
    const [, name, inline] = match;
    if (Object.hasOwn(options, name)) throw Error('Specify --' + name + ' only once.');
    const value = inline ?? flags[++index];
    if (!value?.trim() || value.startsWith('-')) throw Error('Supply a value for --' + name + '.');
    options[name] = value;
  }
  const { out, view = 'full' } = options;
  if (!out) throw Error('Specify --out and a new local folder.');
  if (!views.includes(view)) throw Error('Available views for this scene are ' + views.join(', ') + '.');
  const inspection = scene === 'examples/inspection';
  const model = options.model ?? (inspection ? 'lens' : null);
  if (inspection ? !['lens', 'hall', 'atlas', 'skiff'].includes(model) : model !== null) {
    throw Error('Choose --model lens, hall, atlas or skiff only with examples/inspection.');
  }
  const seconds = options.time ?? '0';
  const time = Number(seconds);
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(seconds) || !Number.isFinite(time)) {
    throw Error('Use non-negative decimal seconds for --time.');
  }
  if (scene === 'examples/physics' && time > 60) throw Error('Bell replay supports times up to 60 seconds.');
  function pixels(name, fallback) {
    if (!Object.hasOwn(options, name)) return fallback;
    const size = Number(options[name]);
    if (!/^\d+$/.test(options[name]) || size < 1 || size > 8192) {
      throw Error('Use an integer from 1 to 8192 for --' + name + '.');
    }
    return size;
  }
  const width = pixels('width', 1280), height = pixels('height', 720);
  const limit = scene === 'examples/flags' ? 2_400_000 : scene === 'examples/physics' ? 8_294_400 : 3_200_000;
  if (width * height > limit) throw Error('Choose a smaller viewport. This scene supports up to ' + limit + ' pixels.');
  return { scene, out, view, model, width, height, time };
}

export function routeFor({ scene, view, model, time }, pass) {
  const search = new URLSearchParams({ t: String(time), ui: '0', pass, view });
  if (model) search.set('model', model);
  return '/' + scene + '/?' + search;
}

function stat(path) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function directory(path) {
  const info = stat(path);
  if (!info?.isDirectory() || info.isSymbolicLink()) throw Error('Use an existing local parent folder without symbolic links.');
  return info;
}

function sameDirectory(path, initial) {
  const now = directory(path);
  if (initial.dev !== now.dev || initial.ino !== now.ino) throw Error('The destination changed during capture.');
}

function outputPath(root, out) {
  // Refuse drive-relative names, UNC paths, traversal after a normal component
  // and Windows device names even on POSIX, so a recipe stays portable.
  if (/^[\\/]{2}|[\x00-\x1f\x7f<>?"*|]/.test(out) || /[\\/]$/.test(out) ||
      (sep === '/' && out.includes('\\')) || (parse(out).root && !isAbsolute(out))) {
    throw Error('Use a plain local folder for --out.');
  }
  let named = false;
  for (const part of out.slice(parse(out).root.length).split(/[\\/]/)) {
    if (!named && (part === '.' || part === '..')) continue;
    if (!part || /[. ]$|:|^ |^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(part) ||
        /^(?:\.git|node_modules)$/i.test(part)) throw Error('Unsafe --out folder name.');
    named = true;
  }
  if (!named) throw Error('Use a new local directory for --out.');
  const target = resolve(root, out);
  const parent = dirname(target);
  // macOS exposes the system temporary folders through these fixed aliases.
  const canonical = process.platform === 'darwin' ? parent.replace(/^\/(tmp|var)(?=\/|$)/, '/private/$1') : parent;
  let folder = parse(canonical).root;
  for (const part of canonical.slice(folder.length).split(sep).filter(Boolean)) {
    folder = join(folder, part);
    directory(folder);
  }
  const result = join(folder, parse(target).base);
  if (stat(result)) throw Error('The output already exists. Choose a fresh --out folder.');
  return result;
}

// Validate before browser launch. Reserve the leaf only after all passes have
// passed validation. Exclusive creation also handles concurrent exporters.
export function prepareOutput(project, { scene, out }) {
  const root = realpathSync.native(project);
  const [group, name] = scene.split('/');
  directory(join(root, group));
  const source = join(root, group, name);
  directory(source);
  if (!stat(join(source, 'index.html'))?.isFile()) throw Error('Missing scene index.html or unsafe symbolic link.');
  const target = outputPath(root, out);
  const parent = dirname(target);
  const parentInfo = directory(parent);
  return (images, measurements) => {
    if (outputPath(root, out) !== target) throw Error('The output folder changed.');
    sameDirectory(parent, parentInfo);
    mkdirSync(target, { mode: 0o700 });
    const destination = directory(target);
    function write(name, data) {
      sameDirectory(parent, parentInfo);
      sameDirectory(target, destination);
      writeFileSync(join(target, name), data, { flag: 'wx', mode: 0o600 });
    }
    for (const pass of PASSES) write(pass + '.png', images[pass]);
    write('measurements.json', JSON.stringify(measurements, null, 2) + '\n');
  };
}
