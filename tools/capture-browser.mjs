import { findBrowser } from './brief-doctor.mjs';

// Shared by the scene exporter and browser tests. Always use a fresh profile.
export function launchOptions() {
  const browser = findBrowser();
  if (!browser) {
    throw new Error(process.env.ASTRA_CHROME
      ? 'ASTRA_CHROME must be an absolute path to an executable browser.'
      : 'No local Chrome or Chromium found. Set ASTRA_CHROME or install Playwright Chromium.');
  }
  const cpu = process.env.ASTRA_CPU === '1';
  const args = cpu
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal'] : [])];
  return { headless: true, executablePath: browser.file, args };
}
