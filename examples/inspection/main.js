import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStudio, loadModel } from './studio.js';

const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const clean = params.get('ui') === '0';
const requestedTime = Number(params.get('t'));
const TIMELINE = { orbit: 16, move: 540, highlight: 720 };
const turn = (Number.isFinite(requestedTime) ? requestedTime : 0) % TIMELINE.orbit / TIMELINE.orbit;
const phase = 2 * Math.PI * turn;
const names = { lens: 'Meridian', hall: 'Brass gallery', atlas: 'Atlas', skiff: 'River skiff' };
const sources = { lens: 'Blender', hall: 'Unreal export', atlas: 'Skyfleet', skiff: 'Jade Passage' };
const canvas = $('#scene');
const probe = $('#probe');
const status = $('#status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const state = {
  model: Object.hasOwn(names, params.get('model')) ? params.get('model') : 'lens',
  pass: ['clay', 'wire'].includes(params.get('pass')) ? params.get('pass') : 'final',
  detail: params.get('view') === 'detail',
};
document.body.classList.toggle('clean', clean);
window.__frameReady = false;

function showError(error) {
  status.hidden = false;
  status.textContent = 'Preview unavailable. Check WebGL 2 and the local model files, then reload.';
  console.error(error);
}

function start() {
  const studio = createStudio(canvas);
  const camera = new THREE.PerspectiveCamera();
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = .15;
  controls.rotateSpeed = .64;
  const raycaster = new THREE.Raycaster();
  let active, frame, move, flash;
  let contextLost = false;
  let revision = 0;

  function syncUI(writeURL = true) {
    const { model, detail, pass } = state;
    document.body.classList.toggle('gallery', model === 'hall');
    $('h1').textContent = names[model];
    $('#source').textContent = sources[model];
    document.title = names[model] + ' · GLB browser preview';
    canvas.setAttribute('aria-label', names[model] + ', interactive 3D model');
    for (const key of ['model', 'pass']) {
      for (const button of document.querySelectorAll('[data-' + key + ']')) {
        button.setAttribute('aria-pressed', state[key] === button.dataset[key]);
      }
    }
    $('#detail').setAttribute('aria-pressed', detail);
    $('#detail span').textContent = detail ? 'Full view' : 'Detail';
    if (writeURL && location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('model', model);
      url.searchParams.set('pass', pass);
      if (detail) url.searchParams.set('view', 'detail');
      else url.searchParams.delete('view');
      history.replaceState(null, '', url);
    }
  }

  function measure() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !active) return;
    const hall = active.id === 'hall';
    const aspect = width / height;
    const top = clean ? 0 : $('header').getBoundingClientRect().bottom;
    const bottom = clean ? 0 : height - $('footer').getBoundingClientRect().top;
    const room = Math.max(.5, 1 - (top + bottom) / height);
    // Preserve the exported camera framing at 16:9, with more room on narrow screens.
    const wide = aspect > 1.1;
    const vertical = hall ? Math.tan(THREE.MathUtils.degToRad(active.camera.fov) / 2) : .078 / .405;
    const horizontal = hall ? (state.detail ? .278 : .24) : .099 / .405;
    const fit = hall ? Math.min(wide ? .366 : .548, .309 / room) : .16 / room;
    const halfFrame = active.vessel ? Math.max(.78 / room, 1.19 / aspect) / 5 :
      Math.max(vertical, horizontal / aspect, fit);
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(halfFrame));
    const desktopShift = hall ? .016 : .042;
    const shift = active.vessel ? 0 : hall || state.detail ? (wide && !clean ? desktopShift : 0) : .052;
    camera.setViewOffset(width, height, 0, (bottom - top) * .5 + shift * height, width, height);
    studio.resize(width, height);
    requestFrame();
  }

  function configureCamera() {
    const hall = active.id === 'hall';
    camera.near = hall ? .02 : .001;
    camera.far = hall ? 60 : active.vessel ? 40 : 12;
    controls.minAzimuthAngle = hall ? -.4 : -Infinity;
    controls.maxAzimuthAngle = hall ? .4 : Infinity;
    controls.minPolarAngle = hall ? 1.17 : .17;
    controls.maxPolarAngle = active.vessel ? Math.PI - .05 : hall ? 1.71 : Math.PI / 2;
    controls.minDistance = active.vessel ? .55 : hall ? 1.25 : .155;
    controls.maxDistance = active.vessel ? 12 : hall ? 6.51 : .66;
    measure();
  }

  function preset() {
    const detail = state.detail;
    const hall = active.id === 'hall';
    const target = hall ? new THREE.Vector3(0, 1.5, 0) :
      new THREE.Vector3(0, .046, detail ? -.002 : -.06);
    let offset;
    if (active.vessel) {
      target.set(0, 0, 0);
      offset = active.id === 'atlas' ? new THREE.Vector3(45, 24, 67) :
        new THREE.Vector3(-.43, .55, 1);
      offset.normalize().multiplyScalar(detail ? 2.25 : 5).applyAxisAngle(camera.up, phase);
    } else if (hall) {
      offset = detail ? new THREE.Vector3(.47, .16, 2.05) :
        active.camera.getWorldPosition(new THREE.Vector3()).sub(target);
      offset.applyAxisAngle(camera.up, Math.sin(phase) * (detail ? .13 : .215));
    } else {
      const pitch = detail ? .064 : .235;
      const yaw = detail ? .17 + .14 * Math.sin(phase) : .66 + phase;
      offset = new THREE.Vector3().setFromSphericalCoords(
        detail ? .263 : .405, Math.PI / 2 - pitch, yaw
      );
    }
    return { target, offset: new THREE.Spherical().setFromVector3(offset) };
  }

  function place({ target, offset }) {
    controls.target.copy(target);
    camera.position.setFromSpherical(offset).add(target);
    controls.update();
  }

  function frameView(animate) {
    if (!active) return;
    move = null;
    // Flush residual inertia before measuring the start of the next camera move.
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    const end = preset();
    if (animate && !reduced.matches) {
      const target = controls.target.clone();
      const offset = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
      const angle = end.offset.theta - offset.theta;
      end.offset.theta = offset.theta + Math.atan2(Math.sin(angle), Math.cos(angle));
      move = { start: performance.now(), target, offset, end };
    } else {
      place(end);
    }
    requestFrame();
  }

  function requestFrame() {
    if (!frame && active && !contextLost) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = null;
    if (!active || contextLost) return;
    if (move) {
      const amount = THREE.MathUtils.smoothstep(now - move.start, 0, TIMELINE.move);
      const { target, offset, end } = move;
      const axis = key => THREE.MathUtils.lerp(offset[key], end.offset[key], amount);
      place({
        target: target.clone().lerp(end.target, amount),
        offset: new THREE.Spherical(axis('radius'), axis('phi'), axis('theta')),
      });
      if (amount === 1) move = null;
      else requestFrame();
    } else {
      controls.update();
    }
    if (flash) {
      const strength = 1 - THREE.MathUtils.smoothstep(now - flash.start, 0, TIMELINE.highlight);
      flash.material.emissive.copy(flash.tint).multiplyScalar(strength).add(flash.original);
      if (strength === 0) flash = null;
      else requestFrame();
    }
    studio.draw(camera);
    status.hidden = true;
    window.__frameReady = true;
  }
  controls.addEventListener('change', requestFrame);
  controls.addEventListener('start', () => { move = null; });
  new ResizeObserver(measure).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    contextLost = true;
    window.__frameReady = false;
    status.hidden = false;
    status.textContent = 'Waiting for the graphics device…';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    studio.restore();
    requestFrame();
  });

  const label = material => material.name.replace(/\s*\/ PBR$/, '');
  const swatch = (node, material) => node.style.setProperty('--base', '#' + material.color.getHexString());
  // Keep three decimals when they distinguish the exported finishes.
  const factor = value => value.toFixed(3).replace(/0$/, '');
  function clearFlash() {
    if (flash) flash.material.emissive.copy(flash.original);
    flash = null;
  }
  function select(material, part) {
    clearFlash();
    probe.open = false;
    $('summary').title = part ? part.replace(/^\d+ \/ /, '') : 'Inspect materials';
    probe.classList.toggle('selected', !!material);
    $('#clear').disabled = !material;
    $('#material').textContent = material ? label(material) : 'Pick a material';
    const values = material
      ? ['Metal ' + factor(material.metalness), 'Rough ' + factor(material.roughness)]
      : [active.meshes.length + (active.vessel ? ' parts' : ' meshes'), active.materials.length + ' materials'];
    if (material?.transmission) values.push('IOR ' + material.ior.toFixed(2));
    $('#values').textContent = values.join(' · ');
    for (const [index, button] of [...$('#list').children].entries()) {
      button.setAttribute('aria-pressed', active.materials[index] === material);
    }
    if (material) {
      swatch(probe, material);
      if (state.pass === 'final' && !reduced.matches && !clean) {
        flash = { material, original: material.emissive.clone(), tint: new THREE.Color(.035, .31, .25), start: performance.now() };
      }
    }
    requestFrame();
  }

  function menu() {
    $('#list').replaceChildren();
    for (const material of active.materials) {
      const button = document.createElement('button');
      swatch(button, material);
      for (const text of [label(material), factor(material.metalness), factor(material.roughness)]) {
        const span = document.createElement('span');
        span.textContent = text;
        button.append(span);
      }
      button.addEventListener('click', () => {
        select(material);
        $('summary').focus();
      });
      $('#list').append(button);
    }
    select(null);
  }

  async function load(updateURL) {
    const token = ++revision;
    window.__frameReady = false;
    status.hidden = false;
    status.textContent = 'Preparing ' + names[state.model] + '…';
    clearFlash();
    probe.open = false;
    probe.inert = true;
    move = active = null;
    syncUI(updateURL);
    try {
      const model = await loadModel(state.model);
      if (revision !== token) return;
      active = model;
      studio.show(model, state.pass);
      configureCamera();
      frameView(false);
      menu();
      probe.inert = false;
    } catch (error) {
      if (revision === token) showError(error);
    }
  }

  function view(detail) {
    state.detail = detail;
    syncUI();
    measure();
    frameView(true);
  }
  for (const button of document.querySelectorAll('[data-model]')) {
    button.addEventListener('click', () => {
      if (active?.id === button.dataset.model) return;
      state.model = button.dataset.model;
      state.detail = false;
      load(true);
    });
  }
  for (const button of document.querySelectorAll('[data-pass]')) {
    button.addEventListener('click', () => {
      state.pass = button.dataset.pass;
      syncUI();
      clearFlash();
      if (!active) return;
      window.__frameReady = false;
      studio.show(active, state.pass);
      requestFrame();
    });
  }
  $('#detail').addEventListener('click', () => view(!state.detail));
  $('#reset').addEventListener('click', () => view(false));
  $('#clear').addEventListener('click', () => {
    if (active) select(null);
    $('summary').focus();
  });
  document.addEventListener('pointerdown', event => {
    if (!probe.contains(event.target)) probe.open = false;
  });

  let press;
  canvas.addEventListener('pointerdown', event => {
    press = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
  });
  canvas.addEventListener('pointermove', event => {
    if (press && Math.hypot(press.x - event.clientX, press.y - event.clientY) > 5) press = null;
  });
  canvas.addEventListener('pointercancel', () => { press = null; });
  canvas.addEventListener('pointerup', event => {
    if (!press || !active || clean) return;
    press = null;
    const point = new THREE.Vector2(2 * event.clientX / canvas.clientWidth - 1, 1 - 2 * event.clientY / canvas.clientHeight);
    raycaster.setFromCamera(point, camera);
    const [hit] = raycaster.intersectObjects(active.meshes.filter(part => part.mesh.visible).map(part => part.mesh), false);
    const part = active.meshes.find(entry => entry.mesh === hit?.object);
    select(part?.material, part?.mesh.userData.name);
  });

  document.addEventListener('keydown', event => {
    if (!active || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') {
      if (probe.open) {
        probe.open = false;
        $('summary').focus();
      } else select(null);
    } else if (key === 'd') view(!state.detail);
    else if (key === 'home') view(false);
    else if (event.target === canvas) {
      move = null;
      const offset = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if (key === 'arrowleft') offset.theta -= .09;
      else if (key === 'arrowright') offset.theta += .09;
      else if (key === 'arrowup') offset.phi -= .07;
      else if (key === 'arrowdown') offset.phi += .07;
      else if (key === '+' || key === '=') offset.radius /= 1.14;
      else if (key === '-') offset.radius *= 1.14;
      else return;
      place({ target: controls.target, offset });
      requestFrame();
    } else return;
    event.preventDefault();
  });
  load(false);
}

try {
  start();
} catch (error) {
  showError(error);
}
