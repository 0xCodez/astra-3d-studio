import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// An explicit file list keeps editor state, credentials and arbitrary extra files
// out of new scenes. BRIEF.md is the completion marker and is always written last.
const FILES = [
  'index.html', 'style.css', 'main.js', 'stage.js', 'geometry.js', 'materials.js',
  'lighting.js', 'motion.js', 'qa.js', 'QA.md', 'BRIEF.md',
];
const MAX_SLUG = 48;
const RESERVED = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/;
const LATIN = {
  а: 'a', б: 'b', в: 'v', г: 'g', ґ: 'g', д: 'd', е: 'e', ё: 'yo', є: 'ye',
  ж: 'zh', з: 'z', и: 'i', і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh',
  ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu',
  я: 'ya', ß: 'ss', ø: 'o', ł: 'l', æ: 'ae', œ: 'oe',
};

export function deriveSlug(idea) {
  const normalized = idea.normalize('NFC').toLowerCase();
  const ascii = Array.from(normalized, ch => LATIN[ch] ?? ch).join('')
    .normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-');
  const slug = ascii.replace(/^-/, '').slice(0, MAX_SLUG).replace(/-$/, '');
  if (slug && !RESERVED.test(slug)) return slug;
  // Keep scripts without a local transliteration stable and distinct.
  return 'scene-' + createHash('sha256').update(normalized).digest('hex').slice(0, 10);
}

export class BriefError extends Error {}

export function parseBrief(args) {
  let idea;
  let slug;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--slug' || arg.startsWith('--slug=')) {
      if (slug !== undefined) throw new BriefError('Specify --slug only once.');
      slug = arg === '--slug' ? args[++index] : arg.slice('--slug='.length);
      if (!slug) throw new BriefError('Supply a value for --slug.');
    } else if (arg.startsWith('-') || idea !== undefined) {
      throw new BriefError('Pass one quoted idea and an optional --slug.');
    } else {
      idea = arg;
    }
  }
  if (!idea?.trim() || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(idea)) {
    throw new BriefError('Supply a non-empty scene idea in plain text.');
  }
  idea = idea.replace(/\r\n?/g, '\n').trim();
  slug ??= deriveSlug(idea);
  if (slug.length > MAX_SLUG || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || RESERVED.test(slug)) {
    throw new BriefError(`Choose a portable slug of up to ${MAX_SLUG} lowercase letters, digits and single hyphens.`);
  }
  return { idea, slug };
}

function directory(folder, checkCanonical = true) {
  const info = lstatSync(folder, { throwIfNoEntry: false });
  if (!info?.isDirectory() || info.isSymbolicLink() ||
      (checkCanonical && realpathSync.native(folder) !== folder)) {
    throw new BriefError('Expected a local directory. Symbolic links and redirected folders are unsupported.');
  }
  return info;
}

function readTemplates(root, { idea, slug }) {
  const templates = join(root, 'templates');
  const folder = join(templates, 'scene');
  directory(templates);
  directory(folder);
  return FILES.map(name => {
    const path = join(folder, name);
    if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) {
      throw new BriefError(`Missing or unsafe scene template: ${name}`);
    }
    let text = readFileSync(path, 'utf8');
    if (name === 'BRIEF.md') {
      if (!text.includes('__IDEA__')) throw new BriefError('The brief template needs an __IDEA__ placeholder.');
      // Indented Markdown keeps even fences and HTML in the request inert.
      // A callback preserves dollar signs and avoids recursive substitutions.
      text = text.replaceAll('__SLUG__', slug)
        .replace('__IDEA__', () => idea.split('\n').map(line => '    ' + line).join('\n'));
    }
    return [name, text];
  });
}

function makeDirectory(path, allowExisting) {
  try {
    mkdirSync(path, { mode: 0o700 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (!allowExisting) throw new BriefError('That scene path already exists. Choose a fresh --slug.');
  }
}

// The CLI supplies its own studio root. The request cannot choose a parent path.
export function createBrief(studioRoot, args) {
  const request = parseBrief(args);
  directory(resolve(studioRoot), false);
  const root = realpathSync.native(studioRoot);
  const files = readTemplates(root, request);
  const work = join(root, 'work');
  const destination = join(work, request.slug);
  makeDirectory(work, true);
  const workInfo = directory(work);
  makeDirectory(destination, false);
  const sceneInfo = directory(destination);
  for (const [name, text] of files) {
    const currentWork = directory(work);
    const currentScene = directory(destination);
    if (currentWork.dev !== workInfo.dev || currentWork.ino !== workInfo.ino ||
        currentScene.dev !== sceneInfo.dev || currentScene.ino !== sceneInfo.ino) {
      throw new BriefError('A destination directory changed while writing. Inspect the incomplete scene.');
    }
    writeFileSync(join(destination, name), text, { flag: 'wx', mode: 0o600 });
  }
  return `work/${request.slug}`;
}
