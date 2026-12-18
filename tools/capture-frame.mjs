// Playwright installs this observer before the first Three.js import. Record the
// last perspective scene draw, excluding full-screen postprocessing. A second
// wire draw can submit lines instead of triangles.
export function observeCamera() {
  const observations = new WeakMap();
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail: scene }) => {
    if (!scene?.isScene) return;
    const original = scene.onAfterRender;
    scene.onAfterRender = function (renderer, subject, camera, ...args) {
      original?.call(this, renderer, subject, camera, ...args);
      if (!camera?.isPerspectiveCamera || !renderer.domElement?.isConnected) return;
      const world = camera.matrixWorld.elements;
      const { calls, triangles, lines, points } = renderer.info.render;
      observations.set(renderer.domElement, {
        camera: {
          position: world.slice(12, 15),
          forward: world.slice(8, 11).map(x => -x),
          up: world.slice(4, 7),
          verticalFov: camera.getEffectiveFOV(),
          near: camera.near, far: camera.far,
          projection: camera.projectionMatrix.elements.slice(),
        },
        lastDraw: { calls, triangles, lines, points },
      });
    };
  });
  window.__astraReadCamera = canvas => observations.get(canvas);
}

// Read one immutable canvas copy for both the PNG and its statistics. The
// encoded luma values below describe display pixels, not physical luminance.
export async function readFrame({ pass, scene, model, view, time, width, height }) {
  await document.fonts.ready;
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const canvas = document.querySelector('canvas#scene') ?? document.querySelector('canvas');
  if (window.__frameReady !== true || !canvas) throw Error('No ready scene canvas.');
  if (canvas.width !== width || canvas.height !== height) throw Error('Rendering buffer differs from requested size.');
  const checked = key => document.querySelector('[data-' + key + '][aria-pressed=true]')?.dataset[key];
  if (document.querySelector('[data-pass]') && checked('pass') !== pass) throw Error('Wrong active pass.');
  if (model && checked('model') !== model) throw Error('Wrong active model.');
  if (scene === 'examples/flags' && checked('view') !== view) throw Error('Wrong flag lens.');
  if (scene === 'examples/light' || model) {
    const detail = document.querySelector('#detail')?.getAttribute('aria-pressed');
    if (detail !== String(view !== 'full')) throw Error('Wrong camera preset.');
  }
  const observation = window.__astraReadCamera(canvas);
  if (!observation) throw Error('No Three.js perspective camera draw observed.');
  const gl = canvas.getContext('webgl2');
  if (!gl || gl.isContextLost()) throw Error('Missing or lost WebGL 2 context.');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const device = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  // ANGLE can report "Vulkan (SwiftShader Device ...)" for CPU runs.
  const backend = /SwiftShader/i.test(device) ? 'SwiftShader' :
    device.match(/Metal|Direct3D\d*|Vulkan|OpenGL/i)?.[0] || 'WebGL 2';
  let physics;
  if (scene === 'examples/physics') {
    const state = window.__bell?.getState();
    if (!state || state.inside !== (view === 'cutaway') || Math.abs(state.time - time) > .5 / 480 + 1e-9) {
      throw Error('Unexpected bell pose or replay time.');
    }
    physics = { seconds: state.time, angleRadians: state.theta, strikes: state.strikes, inside: state.inside };
  }
  const copy = document.createElement('canvas');
  copy.width = width;
  copy.height = height;
  const ctx = copy.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const histogram = new Uint32Array(256);
  let sum = 0, squares = 0, dark = 0, highlights = 0, visible = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2];
    if (!pixels[i + 3]) continue;
    visible++;
    const luma = (54 * red + 183 * green + 19 * blue + 128) >> 8;
    histogram[luma]++;
    sum += luma;
    squares += luma * luma;
    if (Math.max(red, green, blue) <= 2) dark++;
    if (Math.min(red, green, blue) >= 253) highlights++;
  }
  function percentile(q) {
    let tail = Math.ceil(q * visible);
    return histogram.findIndex(n => (tail -= n) <= 0);
  }
  const round = value => Number(value.toFixed(4));
  const mean = sum / visible;
  const stats = {
    visiblePixels: visible,
    meanLuma: round(mean),
    lumaDeviation: round(Math.sqrt(Math.max(0, squares / visible - mean * mean))),
    p01: percentile(.01), p50: percentile(.5), p99: percentile(.99),
    darkPercent: round(100 * dark / visible),
    whitePercent: round(100 * highlights / visible),
  };
  const qa = window.__sceneQA;
  const sceneQA = qa && {
    ok: qa.ok, finite: qa.finite, grounded: qa.grounded, inFrame: qa.inFrame,
    meshes: qa.meshes, triangles: qa.triangles, dimensionsMM: qa.dimensionsMM, footMM: qa.footMM,
  };
  return { ...observation, stats, sceneQA, physics, backend, ready: true,
    image: copy.toDataURL('image/png').split(',')[1] };
}
