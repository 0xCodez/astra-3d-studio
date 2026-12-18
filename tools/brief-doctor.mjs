import { accessSync, constants, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, delimiter, dirname, isAbsolute, join } from 'node:path';

const { platform, env } = process;
const mac = platform === 'darwin';
const win = platform === 'win32';

function executable(file) {
  if (!file || !isAbsolute(file)) return false;
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

function onPath(names) {
  const dirs = (env.PATH || '').split(delimiter).filter(isAbsolute);
  for (const dir of dirs) {
    for (const name of names) {
      const file = join(dir, name);
      if (executable(file)) return file;
    }
  }
}

function readPackage(location, name) {
  try {
    const pkg = JSON.parse(readFileSync(location, 'utf8'));
    return pkg.name === name && /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(pkg.version) ? pkg.version : null;
  } catch {
    return null;
  }
}

function npmVersion() {
  // Read package metadata instead of launching another npm process or writing a log.
  const command = onPath(win ? ['npm.cmd', 'npm.exe'] : ['npm']);
  for (const candidate of [env.npm_execpath, command]) {
    if (!executable(candidate)) continue;
    const dir = dirname(realpathSync(candidate));
    const version = readPackage(join(dir, '..', 'package.json'), 'npm') ||
      readPackage(join(dir, 'node_modules', 'npm', 'package.json'), 'npm');
    if (version) return version;
  }
  return command ? 'executable present' : null;
}

function installed(root, local, name) {
  const version = readPackage(join(root, 'node_modules', name, 'package.json'), name);
  try {
    return version && local.resolve(name) ? version : null;
  } catch {
    return null;
  }
}

// Playwright's public executablePath() points to desktop Chromium even when
// only the matching headless shell was installed. Never pick a stale revision.
export function headlessShell(desktop) {
  let dir = dirname(desktop);
  while (dir !== dirname(dir)) {
    const revision = /^chromium-(\d+)$/.exec(basename(dir))?.[1];
    if (revision) {
      const folder = join(dirname(dir), 'chromium_headless_shell-' + revision);
      const name = win ? 'chrome-headless-shell.exe' : 'chrome-headless-shell';
      try {
        for (const entry of readdirSync(folder)) {
          const path = join(folder, entry, name);
          if (entry.startsWith('chrome-headless-shell-') && executable(path)) return path;
        }
      } catch {
        // Shell installation is optional.
      }
      break;
    }
    dir = dirname(dir);
  }
}

export function findBrowser(local = createRequire(import.meta.url)) {
  if (env.ASTRA_CHROME) {
    return executable(env.ASTRA_CHROME) ? { file: env.ASTRA_CHROME, label: 'ASTRA_CHROME executable' } : null;
  }
  const apps = ['/Applications', join(homedir(), 'Applications')];
  const locations = mac
    ? apps.flatMap(dir => ['Google Chrome', 'Chromium'].map(name => join(dir, name + '.app', 'Contents', 'MacOS', name)))
    : win ? [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean)
      .map(dir => join(dir, 'Google', 'Chrome', 'Application', 'chrome.exe')) : [];
  const command = onPath(win ? ['chrome.exe', 'chromium.exe'] :
    ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']);
  const system = locations.find(executable) || command;
  const native = system ? { file: system, label: 'system executable' } : null;
  const cpu = env.ASTRA_CPU === '1';
  if (!cpu && native) return native;
  try {
    const target = local('playwright').chromium.executablePath();
    const desktop = executable(target) ? { file: target, label: 'Playwright Chromium executable' } : null;
    if (!cpu && desktop) return desktop;
    const shell = headlessShell(target);
    if (shell) return { file: shell, label: 'Playwright headless shell' };
    if (desktop) return desktop;
  } catch {
    // The Playwright package or this platform may be unavailable.
  }
  return native;
}

function blender() {
  if (onPath([win ? 'blender.exe' : 'blender'])) return 'executable on PATH';
  const roots = mac ? ['/Applications', join(homedir(), 'Applications')] :
    win && env.ProgramFiles ? [join(env.ProgramFiles, 'Blender Foundation')] : [];
  for (const base of roots) {
    try {
      for (const folder of readdirSync(base)) {
        if (!/^Blender(?:[ .]|$)/i.test(folder)) continue;
        const target = mac ? join(base, folder, 'Contents/MacOS/Blender') : join(base, folder, 'blender.exe');
        if (executable(target)) return 'application installed';
      }
    } catch {
      // The user-specific application directory may not exist.
    }
  }
  return null;
}

function unreal(root) {
  const python = onPath(win ? ['python.exe', 'python3.exe'] : ['python3']);
  // Avoid OS shims that can launch the Microsoft Store or an installer prompt.
  if (!python || /[\\/]WindowsApps[\\/]/i.test(python)) return null;
  if (mac && python === '/usr/bin/python3' &&
      !executable('/Library/Developer/CommandLineTools/usr/bin/python3') &&
      !executable('/Applications/Xcode.app/Contents/Developer/usr/bin/python3')) return null;
  const script = join(root, 'adapters', 'unreal', 'bridge.py');
  const result = spawnSync(python, ['-B', '-E', '-S', script, 'discover'], {
    cwd: root, encoding: 'utf8', timeout: 5000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
  });
  try {
    const report = JSON.parse(result.stdout);
    if (result.status !== 0 || report.status !== 'discovery' || report.launched !== false) return null;
    return report.editors.filter(item => /^5\.\d+$/.test(item.version)).map(item =>
      item.version + (item.glb_exporter ? ' with GLB export' : ''));
  } catch {
    return null;
  }
}

export function doctor(root) {
  const local = createRequire(join(root, 'package.json'));
  const [major, minor] = process.versions.node.split('.').map(Number);
  const supported = major >= 24 || (major === 22 && minor >= 12);
  const editors = unreal(root);
  const checks = [];
  function check(scope, name, value, fallback = 'unavailable') {
    checks.push({ scope, name, available: !!value, detail: value || fallback });
  }
  check('core', 'Node', supported && process.versions.node, process.versions.node + ' (use 22.12+ on 22.x, or 24+)');
  check('core', 'npm', npmVersion());
  check('core', 'Three.js', installed(root, local, 'three'));
  check('core', 'Vite', installed(root, local, 'vite'));
  check('capture', 'Playwright', installed(root, local, 'playwright'));
  check('capture', 'Chrome / Chromium', findBrowser(local)?.label,
    env.ASTRA_CHROME ? 'ASTRA_CHROME needs an absolute executable path' : 'no local executable detected');
  check('optional', 'Blender', blender(), 'no local executable detected');
  check('optional', 'Unreal bridge', editors && 'discovery completed', 'discovery unavailable');
  check('optional', 'Unreal Engine', editors?.join(', '), editors ? 'no compatible editor detected' : 'unchecked');
  return { ok: checks.every(row => row.scope !== 'core' || row.available), checks };
}
