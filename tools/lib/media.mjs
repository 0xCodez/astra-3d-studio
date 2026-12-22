// Capture FFmpeg output in memory for local study sheets.
import { spawnSync } from 'node:child_process';

// Run a command, fail loudly with its stderr tail. Returns stdout (string, or Buffer with { binary }).
function run(command, args, { binary = false, input = undefined, maxBuffer = 1 << 30 } = {}) {
  const result = spawnSync(command, args, { encoding: binary ? 'buffer' : 'utf8', maxBuffer, input });
  if (result.error) throw new Error(`${command}: ${result.error.message}`);
  if (result.status !== 0) {
    const stderr = String(result.stderr ?? '').trim().split('\n').slice(-8).join('\n');
    throw new Error(`${command} exited ${result.status}\n${stderr}`);
  }
  return result.stdout;
}

export const ffmpeg = (args, opts) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], opts);
