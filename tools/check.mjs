import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGLB, checkJPEG, gallery, models } from './check-assets.mjs';
import { checkLinks } from './check-links.mjs';

const ignored = new Set(['work', 'renders', 'node_modules', 'dist']);
const scenes = ['flags', 'inspection', 'light', 'physics'];
const required = [
  'package.json', 'package-lock.json', 'tools/studio.mjs', 'tools/capture.mjs',
  'AGENTS.md', 'CLAUDE.md', 'README.md', 'START_HERE.md', 'llms.txt', 'public/map/index.html',
  'atlas/index.html', 'atlas/main.js', 'atlas/style.css', 'studio/library.js', 'studio/handout.js',
  'studio/instruction.js', 'studio/research.md', 'studio/review.md', 'studio/review-template.md', 'studio/astra-task.md',
  'studio/atlas/index.json', 'studio/atlas/SHA256SUMS', 'studio/atlas/Astra-Field-Guide.pdf',
  'studio/atlas/compare.html', 'studio/atlas/README.md', 'studio/atlas/CREDITS.md', 'studio/atlas/SOURCING.md',
  'tools/study.mjs', 'tools/models.mjs', 'tools/observe.mjs', 'tools/lib/study-print.mjs', 'tools/smoke-library.mjs',
  ...['blender', 'brief', 'capture', 'highwater', 'unreal', ...scenes].map(name => 'docs/' + name + '.md'),
  ...scenes.flatMap(name => ['index.html', 'style.css', 'main.js'].map(file => 'examples/' + name + '/' + file)),
  ...['index.html', 'style.css', 'main.js', 'geometry.js', 'lighting.js', 'materials.js', 'motion.js',
    'qa.js', 'stage.js', 'QA.md', 'BRIEF.md', 'REFERENCES.md', 'CREDITS.md', 'DECISIONS.md', 'PROMPTS.md'].map(file => 'templates/scene/' + file),
  ...['study', 'turning', 'instrument', 'bench', 'finishes'].map(name => 'adapters/blender/' + name + '.py'),
  ...['bridge', 'gallery', 'interchange', 'materialize'].map(name => 'adapters/unreal/' + name + '.py'),
  ...gallery, ...Object.keys(models),
];

// Report only the source location, never a matching secret or local path.
// Allow shared install roots and documented placeholders such as <username>.
const homePath = /(?:\/(?:Users|home|Volumes)\/|[a-z]:\\+Users\\+)(?!Shared\b|Public\b|Default\b|(?:your[-_ ]?)?(?:user(?:name)?|name)\b|example\b)[\p{L}\p{N}._-]+/iu;
const otherLocalPath = /\/(?:private\/var\/folders|root)\/|file:\/\/\//i;
const credentials = [
  /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[\w-]{30,}|npm_[\w-]{30,})/,
  /\b(?:sk-[\w-]{24,}|xox[baprs]-[\w-]{20,}|AKIA[A-Z0-9]{16}|AIza[\w-]{35})/,
  /-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----/,
  /https?:\/\/[^/\s:@]+:[^/\s@]+@/,
  /\b(?:[\w-]+[-_])?(?:api[_-]?key|(?:auth|access)?[_-]?token|password|secret)["']?\s*[:=]\s*["'](?!example|placeholder|your[-_]|replace[-_])[\w+./=-]{12,}/i,
  /^\s*(?:export\s+)?(?:[\w-]+[-_])?(?:api[_-]?key|(?:auth|access)?[_-]?token|password|secret)\s*=\s*(?!example|placeholder|your[-_]|replace[-_]|process\.env|os\.environ)[\w+./=-]{12,}/i,
];
const privateFile = /^(?:\.env(?:\.(?!example$|sample$|template$).+)?|id_(?:rsa|ed25519|ecdsa)|.*\.(?:key|p12|pfx|pem))$/i;

function hygiene(file, text, errors) {
  const lines = text.split('\n');
  for (const [index, line] of lines.entries()) {
    const local = homePath.test(line) || otherLocalPath.test(line);
    const secret = credentials.some(pattern => pattern.test(line));
    if (local) errors.push(file + ':' + (index + 1) + ' replace local developer path');
    if (secret) errors.push(file + ':' + (index + 1) + ' possible embedded credential');
    // A broken link on this line could otherwise echo the value in a diagnostic.
    if (local || secret) lines[index] = '';
  }
  return lines.join('\n');
}

// Inventory real directory entries only. Link resolution uses this case-sensitive
// list, never an existence check that might follow a symlink or read outside it.
function inventory(root, errors) {
  const files = new Set();
  function visit(folder) {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      if (entry.name === '.git' || (entry.isDirectory() && ignored.has(entry.name))) continue;
      const file = folder ? folder + '/' + entry.name : entry.name;
      if (entry.isSymbolicLink()) errors.push(file + ' symbolic links are not portable');
      else if (entry.isDirectory()) visit(file);
      else if (!entry.isFile()) errors.push(file + ' expected a regular file');
      else if (privateFile.test(entry.name)) errors.push(file + ' remove private configuration or key');
      else files.add(file);
    }
  }
  visit('');
  return files;
}

export function check(root) {
  const errors = [];
  const files = inventory(root, errors);
  const documents = new Map();
  for (const name of required) if (!files.has(name)) errors.push(name + ' missing required file');
  for (const file of files) {
    try {
      const bytes = readFileSync(join(root, file));
      if (/\.(?:md|html|css|[cm]?js|json|py|ya?ml|toml)$/i.test(file) && bytes.includes(0)) {
        errors.push(file + ' unexpected binary data in source file');
        continue;
      }
      if (!bytes.length && (required.includes(file) || /^(examples|templates)\//.test(file))) {
        errors.push(file + ' empty required file');
      }
      if ((file.startsWith('gallery/') || file.startsWith('studio/atlas/frames/')) && /\.jpe?g$/i.test(file)) checkJPEG(bytes);
      else if (Object.hasOwn(models, file)) hygiene(file, checkGLB(bytes, models[file]), errors);
      else if (!bytes.includes(0)) {
        const text = bytes.toString('utf8');
        documents.set(file, hygiene(file, text, errors));
        if (file.endsWith('.json')) {
          try { JSON.parse(text); } catch { errors.push(file + ' invalid JSON'); }
        }
        if (file === 'templates/scene/BRIEF.md') {
          for (const marker of ['__IDEA__', '__STUDIES__']) {
            if (!text.includes(marker)) errors.push(file + ' missing ' + marker + ' placeholder');
          }
        }
      }
    } catch (error) {
      const cause = error.syscall ? 'cannot read file (' + error.code + ')' : error.message;
      errors.push(file + ' ' + cause);
    }
  }
  const links = checkLinks(files, documents, errors);
  return { errors, files: files.size, links };
}

// Before Node 22.18, import.meta.main is unavailable. Resolve aliases such
// as the temporary-directory path on macOS before comparing entry points.
if (import.meta.main ?? (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    const result = check(fileURLToPath(new URL('../', import.meta.url)));
    if (result.errors.length) {
      for (const error of result.errors) console.error('FAIL', error);
      process.exitCode = 1;
    } else {
      console.log('PASS', result.files, 'files,', result.links, 'local links,',
        gallery.length, 'gallery images,', scenes.length, 'examples and', Object.keys(models).length, 'GLBs');
    }
  } catch (error) {
    console.error('Could not inspect the repository. Check directory permissions.', error.code ?? '');
    process.exitCode = 1;
  }
}
