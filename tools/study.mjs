// Offline reference selection. No provider, credentials, cloud or npm packages.
import { copyFileSync, constants, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chapters, selectChapters, caption } from '../studio/library.js';
export { selectChapters };

const repo = fileURLToPath(new URL('../', import.meta.url));
const library = join(repo, 'studio', 'atlas');

const help = [
  'npm run study -- "a wooden skiff, paddle entry and a wake" [--limit 3]',
  'npm run study -- --id skiff,stroke --out crossing [--media]',
  'npm run study -- --list    |    --json for structured results    |    --catalogue for the full Markdown guide',
  'npm run study -- --handbook   |    portable text instructions and all 15 study notes',
  'No external calls. --out writes a fresh renders/studies/<slug> folder with notes, JPEGs and sample code.',
  'Use --media to include the selected sound clips and GLB geometry too.',
  'Use --pdf with --out to create a short Studio.pdf including your exact brief. Needs Chromium and npm ci.',
].join('\n');

const referenceLink = r => '[' + r.label + '](' + encodeURI(r.url).replaceAll('%25','%').replaceAll('(','%28').replaceAll(')','%29') + ')';
export function catalogue() {
  const out = [
    '# The shot library', '',
    'Fifteen short studies from **Skyfleet**, **Jade Passage** and **Twenty Worlds**. ' +
    'Start with a question about your shot. Choose one row, open the images, then try its test on your own geometry.', '',
    '[Field guide · PDF](Astra-Field-Guide.pdf?raw=true) · [Offline comparisons](compare.html?raw=true) · [Reference workflow](SOURCING.md) · [Experiments](lab/README.md) · [Credits](CREDITS.md)', '',
    'For a chat with file access, try `node tools/study.mjs "wooden boat and ripples" --out river --media` from the repository root. ' +
    'Open `renders/studies/river/READ.md` with the adjacent files. Omit `--media` for stills and code only. ' +
    'Use `--id skiff,stroke` for an exact choice. With Playwright Chromium installed, add `--pdf` for an illustrated document containing the supplied brief. Each pack needs a new name. ' +
    'For a text-only chat attach [llms.txt](../../llms.txt). Read the [setup guide](../../START_HERE.md).', '',
    '## Index', '',
    '| Study | Look for |',
    '|---|---|',
    ...chapters.map((c,i) => '| [' + String(i+1).padStart(2,'0') + ' · ' + c.id + '](#' + c.id + ') | ' + c.title + ' |'),
    '', 'Three short clips include the original sound. The two GLBs are simplified static exports. ' +
    'The images labelled “film” and “study” come from different iterations. ' +
    'The cameras, lighting and geometry can change together. These comparisons teach visual decisions. ' +
    'See [the scope of each asset](CREDITS.md) and the [machine-readable index](index.json).', '',
  ];
  for (const c of chapters) {
    const images = c.assets.filter(f => f.endsWith('.jpg'));
    const extras = c.assets.filter(f => !images.includes(f)).map(f =>
      (f.endsWith('.glb') ? '[Download ' : '[Play ') + f.split('/')[1] + '](' + f + '?raw=true)');
    out.push('## ' + c.id, '', '**' + c.title + '** · ' + c.work + ' / ' + c.shot, '',
      '| ' + images.map(caption).join(' | ') + ' |','|' + '---|'.repeat(images.length),
      '| ' + images.map(f => '[![' + caption(f) + '](' + f + ')](' + f + ')').join(' | ') + ' |', '',
      c.compare, '', '**Observe** — ' + c.observe, '', '**Build** — ' + c.build, '', '**Test** — ' + c.reject, '',
      '**Look up** — ' + c.search, '', c.references.map(referenceLink).join(' · '), '');
    if (c.id === 'hull') out.push('**SLOP / WOW** is our shorthand for this rejected shape and its replacement. ' +
      'Opus 5.5 made the first Atlas. Opus 5.6 built the revised geometry under GPT-6.3 Astra’s direction. ' +
      'Astra assembled the film. Judge the difference in construction before comparing the surface treatment.', '');
    out.push([...extras, ...c.code.map(item => '[' + item.function + '()](' + item.file + ')'), '[↑ Index](#index)'].join(' · '), '');
  }
  return out.join('\n');
}

// Keep the no-tools attachment useful without a network connection or vision.
function handbook() {
  const repo = 'https://github.com/0xCodez/astra-3d-studio';
  const site = 'https://0xcodez.github.io/astra-3d-studio/';
  const out = [
    '# Astra 3D Studio', '',
    'Attach this handbook and describe one scene. Include the field guide PDF for visual examples.',
    'Example · A loaded boat slips past a wet basalt wall at dawn. One paddle stroke, six seconds, sound on.',
    '',
    '## How to work', '',
    '1. Preserve the user’s actual subject, approved camera, style, constraints and budget. State assumptions. Choose one to three studies below that would expose a likely failure. Use the mechanism in a new design.',
    '2. The reference scout, authors and reviewers each research real details online where permitted. Look at actual photos and clips, mark timestamps, visible features, unknowns and one falsifiable test. Search with generic terms. Keep user media and private briefs local. Text snippets do not show how a surface looks. A still does not prove timing.',
    '3. Before modelling, Opus 5.6 studies forces, material response, contact and timing. For people, a separate Opus 5.6 specialist studies anatomy, gesture, clothing, hair and props. Send evidence to Astra, with the first frame to test and the failure to watch for.',
    '4. GPT-6.3 Astra Persistent owns all visible models, materials, animation, lighting, sound and integration. Opus handles technical support. Fable 5.2 directs multi-shot work and judges the blind review. Use a named model only when available. Identify gaps and solo checks explicitly.',
    '5. Build in code. Confirm scale and silhouette at 360 px before detailing. Use one clock for action, contact, environmental response and audio. Avoid generated artwork, photo backdrops and unlicensed assets. Request permission before spending or publishing.',
    '6. Inspect final, clay and wire at matching time and angle, then the difficult close-up and playback. Fresh reviewers check form, world, motion and sound on the same revision. Correct the strongest issue, verify again, and stop after three rounds. Separate measurements, observations, estimates and untested aspects.',
    '7. With coding tools, implement and test. In a text-only chat give a precise construction plan, runnable code where possible and an evidence checklist. Never claim to have opened media, used other agents or rendered without evidence.', '',
    '## Available resources', '',
    'Project · ' + repo,
    'Visual guide · ' + site + 'studio/atlas/Astra-Field-Guide.pdf',
    'Before and after · ' + site + 'studio/atlas/compare.html',
    'Sources · ' + repo + '/blob/main/studio/atlas/SOURCING.md',
    'Full local setup · npm ci, then npm run doctor. For Three.js use npm run brief -- "your sentence" --slug first-shot. Replace the calibration gyroscope. Read AGENTS.md and the relevant engine guide.',
    'Atlas example · Opus 5.5 built the early rounded hull. Opus 5.6 rebuilt its geometry under Astra direction. Astra assembled the final shot. These versions differ in camera, environment and finish too. Judge the actual silhouette, not model rankings.', '',
  ];
  for (const c of chapters) {
    out.push('## ' + c.id + ' · ' + c.title, '',
      c.work + ' · ' + c.shot + ' · ' + site + 'atlas/?study=' + c.id,
      c.compare, 'Observe · ' + c.observe, 'Build · ' + c.build, 'Check · ' + c.reject,
      'Find real examples · ' + c.search, ...c.references.map(r => r.label + ' · ' + r.url),
      ...c.code.map(k => k.function + '() · ' + repo + '/blob/main/studio/atlas/' + k.file), '');
  }
  return out.join('\n');
}

function renderNotes(selection, pack, media) {
  const prefix = pack ? '' : 'studio/atlas/';
  const link = name => prefix + name;
  const lines = [
    '# Astra 3D Studio / visual studies', '',
    'Keep the brief and the chosen style. Open the local frames. Study one real wide view, one joint or material and the relevant movement online. Record what was visible, assumptions and a test at the delivery scale.',
    'Examples come from different iterations. Study the named cue, then verify your own shot. If a file is unavailable, mark it unviewed.', '',
  ];
  for (const c of selection) {
    lines.push('## ' + c.title, '', c.work + ' · ' + c.shot, '', c.compare, '',
      '**Look for** — ' + c.observe, '', '**Build** — ' + c.build, '', '**Test** — ' + c.reject, '',
      '**Research query** — ' + c.search, '');
    for (const r of c.references) lines.push('- ' + referenceLink(r));
    lines.push('');
    for (const file of c.assets) {
      if (extname(file) === '.jpg') lines.push('![' + caption(file) + '](' + link(file) + ')', '');
      else if (!pack || media) lines.push('[' + file + '](' + link(file) + ')', '');
      else lines.push('Optional in the full atlas — ' + file, '');
    }
    for (const item of c.code) lines.push('[' + item.function + '()](' + link(item.file) + ')', '');
  }
  lines.push('[Image and source notes](' + link('CREDITS.md') + ')', '',
    'Check the silhouette first, a contact or material crop next and finally the movement at speed. Identify what is still unverified. Never call a solo check independent.', '');
  return lines.join('\n');
}

async function copyPack(slug, selection, media, print, brief) {
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(slug)) throw new Error('Use a short lower-case pack name with dashes.');
  const files = new Set(['CREDITS.md']);
  for (const c of selection) {
    for (const file of c.assets) if (media || file.endsWith('.jpg')) files.add(file);
    for (const item of c.code) files.add(item.file);
  }
  for (const file of files) {
    if (!/^(?:(?:frames|models|clips|lab)\/[a-z0-9_-]+\.(?:jpg|glb|mp4|py)|CREDITS\.md)$/.test(file)) {
      throw new Error('Unsafe catalogue path');
    }
    if (!existsSync(join(library, file))) throw new Error('Missing ' + file + '. Use the full starter for packs or --json for text.');
  }
  const out = join(repo, 'renders', 'studies', slug);
  if (existsSync(out)) throw new Error('Choose a new name. This pack already exists.');
  const paper = print ? await (await import('./lib/study-print.mjs')).printStudy(library,selection,brief,caption) : null;
  mkdirSync(dirname(out), { recursive:true });
  mkdirSync(out);
  for (const file of files) {
    const dst = join(out, file);
    mkdirSync(dirname(dst), { recursive:true });
    copyFileSync(join(library, file), dst, constants.COPYFILE_EXCL);
  }
  writeFileSync(join(out, 'READ.md'), renderNotes(selection, true, media), {flag:'wx'});
  if (paper) {
    writeFileSync(join(out,'Studio.pdf'),paper,{flag:'wx'});
    console.log(relative(repo, out).split(sep).join('/') + '/Studio.pdf');
  }
  console.log(relative(repo, out).split(sep).join('/') + '/READ.md');
}

async function main(argv) {
  if (argv.includes('--help')) return console.log(help);
  if (argv[0] === '--handbook' && argv.length === 1) return process.stdout.write(handbook());
  if (argv[0] === '--catalogue' && argv.length === 1) return process.stdout.write(catalogue());
  if (argv.includes('--list')) return console.log(chapters.map(c => [c.id,c.title].join(' · ')).join('\n'));
  const args = [], flags = {};
  for (let i=0; i<argv.length; ++i) {
    const key = argv[i];
    if (['--out','--id','--limit'].includes(key)) {
      if (!argv[i+1] || argv[i+1].startsWith('--')) throw new Error('Missing argument for ' + key);
      flags[key] = argv[++i];
    } else if (['--json','--media','--pdf'].includes(key)) flags[key] = true;
    else if (key.startsWith('--')) throw new Error('Unknown option ' + key);
    else args.push(key);
  }
  const limit = Number(flags['--limit'] ?? 3);
  if (!Number.isInteger(limit) || limit < 1 || limit > chapters.length) throw new Error('Invalid limit');
  if (flags['--out'] && flags['--json']) throw new Error('Choose either --out or --json');
  if ((flags['--media'] || flags['--pdf']) && !flags['--out']) throw new Error('Use --media / --pdf with --out');
  if (args.length && flags['--id']) throw new Error('Supply a brief or an ID list');
  if (!args.length && !flags['--id']) return console.log(help);
  const selection = flags['--id'] ? [...new Set(flags['--id'].split(','))].map(id => {
    const found = chapters.find(c => c.id === id);
    if (!found) throw new Error('Unknown ID ' + id + '. Try --list');
    return found;
  }) : selectChapters(args.join(' '), limit);
  if (!selection.length) throw new Error('No close match. Use --list, or research the subject from scratch.');
  if (flags['--out']) return copyPack(flags['--out'], selection, flags['--media'], flags['--pdf'], args.join(' '));
  console.log(flags['--json'] ? JSON.stringify(selection, null, 2) : renderNotes(selection, false, true));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
