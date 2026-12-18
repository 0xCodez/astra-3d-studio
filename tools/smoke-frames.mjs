import assert from 'node:assert/strict';

// All four renderers preserve the WebGL buffer. Read it independently of the
// overlay so a changed button or counter can never pass as a changed frame.
async function sampleCanvas() {
  await document.fonts.ready;
  // A control can request its draw while the ready flag is still true.
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const canvas = document.querySelector('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl || gl.isContextLost()) throw new Error('WebGL 2 context unavailable');
  const error = gl.getError();
  if (error !== gl.NO_ERROR) throw new Error('WebGL error 0x' + error.toString(16));
  const { width, height } = canvas.getBoundingClientRect();
  if (width !== innerWidth || height !== innerHeight || canvas.width !== width || canvas.height !== height) {
    throw new Error('Wrong viewport or drawing buffer ' + [width, height, canvas.width, canvas.height]);
  }
  if (document.elementFromPoint(width / 2, height / 2) !== canvas) {
    throw new Error('The middle of the canvas is covered');
  }
  const thumbnail = document.createElement('canvas');
  thumbnail.width = 96;
  thumbnail.height = 72;
  const ctx = thumbnail.getContext('2d');
  ctx.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height);
  const rgba = ctx.getImageData(0, 0, thumbnail.width, thumbnail.height).data;
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    pixels: btoa(String.fromCharCode(...rgba)),
    renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
  };
}

export async function frame(page, name) {
  await page.waitForFunction(() => window.__frameReady === true);
  const sample = await page.evaluate(sampleCanvas);
  if (process.env.ASTRA_CPU === '1') assert.match(sample.renderer, /SwiftShader/i, 'Expected SwiftShader');
  const rgba = Buffer.from(sample.pixels, 'base64');
  let sum = 0, squared = 0, edges = 0;
  let previous = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const y = (rgba[i] + 2 * rgba[i + 1] + rgba[i + 2]) / 4;
    sum += y;
    squared += y * y;
    if (Math.abs(y - previous) > 12) edges++;
    previous = y;
  }
  const pixels = rgba.length / 4;
  const spread = Math.sqrt(squared / pixels - (sum / pixels) ** 2);
  // Reject empty canvases and plain background gradients, without a
  // GPU-specific reference image or a checksum of antialiased edges.
  assert(spread > 4 && edges > pixels * .01,
    name + ' is blank or lacks detail. Contrast ' + spread.toFixed(2) + ', sharp transitions ' + edges);
  return { name, rgba, renderer: sample.renderer };
}

export function difference(a, b) {
  let sum = 0;
  for (let i = 0; i < a.rgba.length; i++) {
    if (i % 4 !== 3) sum += Math.abs(a.rgba[i] - b.rgba[i]);
  }
  return sum / (a.rgba.length * .75);
}

export function changed(a, b, minimum = 1) {
  const delta = difference(a, b);
  assert(delta > minimum, a.name + ' and ' + b.name + ' look alike. Mean RGB change ' + delta.toFixed(3));
  return b;
}

export async function layout(page, clean = false) {
  const issues = await page.evaluate(hiddenUI => {
    const errors = [];
    if (document.documentElement.scrollWidth > innerWidth) errors.push('horizontal overflow');
    const controls = [...document.querySelectorAll('button, input, summary')].filter(node => node.checkVisibility());
    if (hiddenUI && controls.length) errors.push('controls visible during capture');
    if (!hiddenUI && !controls.length) errors.push('missing interface');
    for (const control of controls) {
      const { left, top, width, height, right, bottom } = control.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1 || !control.contains(hit)) {
        errors.push('clipped or obscured ' + (control.id || control.ariaLabel || control.innerText));
      }
    }
    return errors;
  }, clean);
  assert.deepEqual(issues, [], 'Check the controls at ' + JSON.stringify(page.viewportSize()) + ' on ' + page.url());
}
