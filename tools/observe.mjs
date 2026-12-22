// Build a small, private evidence sheet from media already available locally.
// Never fetch the credited URL, upload pixels, or mark a candidate as observed.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { ffmpeg } from './lib/media.mjs';

const help = [
  'npm run observe -- PROJECT SHOT ID LOCAL_FILE SOURCE [START_SECONDS SAMPLES_PER_SECOND]',
  'ID e.g. PHY-wash-01. SOURCE is a public HTTPS page or "local" for a private reference.',
  'No time arguments = still. Two time arguments = 12 samples in reading order.',
  'Only use local stills and clips you are allowed to study. Nothing is uploaded.',
].join('\n');

function main(argv) {
  if (argv.includes('--help')) return console.log(help);
  if (![5, 7].includes(argv.length)) throw new Error(help);
  const [project, shot, id, file, source, startRaw, hzRaw] = argv;
  const slug = /^[a-z0-9][a-z0-9-]{0,63}$/;
  if (![project, shot].every(x => slug.test(x)) || !/^(REF|PHY|CHR)-[A-Za-z0-9-]{1,60}$/.test(id)) {
    throw new Error('Invalid project, shot or reference ID.\n' + help);
  }
  if (source !== 'local') {
    const u = new URL(source);
    if (u.protocol !== 'https:' || u.username || u.password || /\s/.test(source)) {
      throw new Error('Credit a public HTTPS page without credentials, or use local.');
    }
  }
  const motion = argv.length === 7;
  const start = Number(startRaw), hz = Number(hzRaw);
  if (motion && !(Number.isFinite(start) && start >= 0 && startRaw.trim() &&
      Number.isFinite(hz) && hz >= 0.25 && hz <= 120)) throw new Error('Invalid start or sample rate.');
  const input = resolve(file);
  if (!/\.(png|jpe?g|webp|avif|mov|mp4|m4v|mkv|webm|ogv|avi)$/i.test(input) || !statSync(input).isFile()) {
    throw new Error('Supply a supported local image or movie, never a playlist.');
  }
  if (motion && /\.(png|jpe?g|webp|avif)$/i.test(extname(input))) throw new Error('Motion requires a clip.');
  const count = motion ? 12 : 1;
  // Request raw samples and check the byte count before tiling. A short clip must
  // never acquire a row of black tiles or masquerade as a full motion observation.
  const video = ['-nostdin', '-protocol_whitelist', 'file', '-threads', '1',
    ...(motion ? ['-ss', String(start)] : []), '-i', input, '-map', '0:v:0', '-an', '-sn', '-dn'];
  const [width, height] = [320, 180];
  const opts = { binary: true, maxBuffer: 8 * 1024 * 1024 };
  const jpeg = ['-map_metadata', '-1', '-frames:v', '1', '-threads', '1', '-q:v', '2', '-c:v', 'mjpeg', '-f', 'image2pipe', 'pipe:1'];
  let picture;
  if (motion) {
    const filters = ['fps=' + hz + ':round=near',
      'scale=320:180:force_original_aspect_ratio=decrease', 'pad=320:180:(ow-iw)/2:(oh-ih)/2', 'setsar=1'];
    const raw = ffmpeg([...video, '-vf', filters.join(','), '-frames:v', String(count),
      '-pix_fmt', 'rgb24', '-c:v', 'rawvideo', '-f', 'rawvideo', 'pipe:1'], opts);
    if (raw.length !== count * width * height * 3) {
      throw new Error('Incomplete study. Start earlier, increase the sampling rate or use a longer clip.');
    }
    picture = ffmpeg(['-nostdin', '-f', 'rawvideo', '-pixel_format', 'rgb24', '-video_size', '320x180',
      '-i', 'pipe:0', '-vf', 'tile=3x4:nb_frames=12', ...jpeg], { ...opts, input: raw });
  } else {
    picture = ffmpeg([...video, '-vf', "scale='min(960,iw)':'min(960,ih)':force_original_aspect_ratio=decrease", ...jpeg], opts);
  }
  if (picture.length < 4 || picture.readUInt16BE(0) !== 0xffd8) throw new Error('Could not decode the study.');
  const folder = join('renders', project, 'ref', shot, id);
  mkdirSync(join('renders', project, 'ref', shot), { recursive: true });
  mkdirSync(folder); // Existing evidence must be left intact.
  const save = (name, bytes) => writeFileSync(join(folder, name), bytes, { flag: 'wx' });
  save('preview.jpg', picture);
  save('source.txt', source + '\n');
  save('evidence.json', JSON.stringify({
    id, shot, source, status: 'unreviewed', preview: 'preview.jpg',
    previewSha256: createHash('sha256').update(picture).digest('hex'),
    sampleSeconds: motion ? Array.from({length: count}, (_, i) => +(start + i / hz).toFixed(6)) : [],
    timing: motion ? 'Requested positions on a resampled timeline, not measured event times.' : 'Still only.',
    observation: '', assumptions: '', sceneDecision: '', rejectionTest: '', checkedOutput: '',
  }, null, 2) + '\n');
  console.log(folder + '\nOpen the JPEG, compare with the original, then report observations and gaps to the coordinator.');
}

try { main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
