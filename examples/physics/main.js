import * as THREE from 'three';
import { instrument } from './instrument.js';
import { station } from './station.js';
import { createBell, advance, replay, stroke, energy, STEP, RIG, TIMELINE } from './mechanics.mjs';
import { chime } from './sound.js';

const RELEASE_DRAG = 14;
const params = new URLSearchParams(location.search);
const pass = ['clay', 'wire'].includes(params.get('pass')) ? params.get('pass') : 'final';
const view = params.get('view');
const frozen = params.has('t'), ui = params.get('ui') === '1' || (!frozen && params.get('ui') !== '0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
const camera = new THREE.PerspectiveCamera(27, 1, 10, 26000);
const scene = new THREE.Scene(), rig = instrument(scene);
const background = station(renderer, scene, camera, rig, pass);
const audio = chime();
const state = frozen ? replay(Number(params.get('t'))) : createBell();
let inside = view === 'cutaway';
let drag = null, lastTime = 0, pending = 0, start = -Infinity, strength = 1;
$('main').hidden = !ui;
$('main').inert = frozen;

function draw() {
  rig.pose(state);
  rig.cutaway(inside);
  renderer.render(scene, camera);
  if (ui) {
    $('#angle').textContent = Math.round(THREE.MathUtils.radToDeg(state.theta)) + '°';
    $('#hits').textContent = state.strikes + (state.strikes === 1 ? ' strike' : ' strikes');
    $('#inside').setAttribute('aria-pressed', String(inside));
  }
  window.__frameReady = true;
}

function resize() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  renderer.setPixelRatio(frozen ? 1 : Math.min(devicePixelRatio, 1.65));
  renderer.setSize(width, height, false);
  const aspect = width / height;
  const detail = view === 'detail', section = view === 'cutaway';
  const target = new THREE.Vector3(...(detail ? [0, 179, 16] : section ? [0, 190, 0] : [0, frozen ? 171 : 179, -6]));
  const distance = detail ? 560 : 900;
  const framing = detail ? [227, 298] : section ? [315, 430] : [frozen ? 498 : 516, 565];
  const usable = ui ? Math.max(0.68, 1 - 82 / height) : 1;
  const span = Math.max(framing[0] / usable, framing[1] / aspect);
  camera.aspect = aspect;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(span / (2 * distance)));
  const sight = detail ? [-0.5, -0.085, 1] : section ? [-0.018, 0.01, 1] : [-0.295, 0.106, 1];
  camera.position.set(...sight).setLength(distance).add(target);
  camera.lookAt(target);
  camera.setViewOffset(width, height, 0, height * (1 - usable) / 2, width, height);
  camera.updateProjectionMatrix();
  background();
  draw();
}

function wake() {
  if (pending || frozen) return;
  lastTime = performance.now();
  pending = requestAnimationFrame(frame);
}

function pullAt(t) {
  return drag ? drag.amount : strength * stroke(t - start);
}

function frame(now) {
  pending = 0;
  const released = !drag && state.step * STEP - start >= TIMELINE.release;
  advance(state, (now - lastTime) / 1000, pullAt, {
    onStrike: audio.strike, drag: reduced.matches && released ? RELEASE_DRAG : 1,
  });
  lastTime = now;
  if (released && energy(state) < 1e-7 && Math.abs(state.cord) < 1e-4) {
    Object.assign(state, { theta: 0, phi: 0, omega: 0, nu: 0, cord: 0, cordRate: 0 });
  } else {
    pending = requestAnimationFrame(frame);
  }
  draw();
}

function ring(amount = 1) {
  audio.unlock();
  strength = amount;
  start = state.step * STEP;
  wake();
}

function reset() {
  cancelAnimationFrame(pending);
  pending = 0;
  drag = null;
  start = -Infinity;
  audio.silence();
  Object.assign(state, createBell());
  draw();
}

function project(localY) {
  const point = rig.cord.localToWorld(new THREE.Vector3(0, localY, 0)).project(camera);
  return new THREE.Vector2((1 + point.x) * canvas.clientWidth / 2, (1 - point.y) * canvas.clientHeight / 2);
}

const picker = new THREE.Raycaster();
function hit(event) {
  const point = new THREE.Vector2(event.clientX, event.clientY);
  const a = project(0), axis = project(-145).sub(a);
  const u = THREE.MathUtils.clamp(point.clone().sub(a).dot(axis) / axis.lengthSq(), 0, 1);
  if (a.addScaledVector(axis, u).distanceTo(point) < 26) return true;
  picker.setFromCamera({ x: 2 * point.x / canvas.clientWidth - 1, y: 1 - 2 * point.y / canvas.clientHeight }, camera);
  return picker.intersectObject(rig.bell).length > 0;
}

function bind() {
  canvas.onpointerdown = event => {
    if (drag || event.button !== 0 || !hit(event)) return;
    audio.unlock();
    canvas.setPointerCapture(event.pointerId);
    const offset = -RIG.crank * Math.sin(state.theta) / RIG.travel;
    const pixels = project(-1000 * RIG.travel).distanceTo(project(0));
    drag = { id: event.pointerId, y: event.clientY, step: null, offset, amount: 0, pixels, moved: false };
    start = -Infinity;
    canvas.style.cursor = 'grabbing';
    wake();
  };
  canvas.onpointermove = event => {
    if (!drag) {
      canvas.style.cursor = hit(event) ? 'grab' : 'default';
    } else if (drag.id === event.pointerId) {
      const dy = event.clientY - drag.y;
      if (Math.abs(dy) > 5) drag.moved = true;
      if (drag.moved) {
        drag.amount = THREE.MathUtils.clamp(drag.offset + dy / drag.pixels, 0, 1);
        if (drag.amount > 0) drag.step ??= state.step;
      }
    }
  };
  canvas.onpointerup = canvas.onlostpointercapture = canvas.onpointercancel = event => {
    if (drag?.id !== event.pointerId) return;
    const { moved, amount, step } = drag;
    drag = null;
    canvas.style.cursor = '';
    if (event.type === 'pointerup') {
      if (!moved) ring();
      else if (amount && (state.step - step) * STEP < TIMELINE.flick) ring(amount);
    }
  };
  // Keep Space on the instrument after mouse clicks. Tab focus keeps native button semantics.
  $('main').addEventListener('click', event => {
    if (event.detail) event.target.closest('button')?.blur();
  });
  $('#ring').onclick = () => ring();
  $('#reset').onclick = reset;
  $('#inside').onclick = () => { inside = !inside; draw(); };
  $('#sound').onclick = event => {
    const button = event.currentTarget;
    const muted = audio.status !== 'muted';
    audio.mute(muted);
    if (!muted) audio.unlock();
    button.setAttribute('aria-pressed', String(muted));
    button.title = muted ? 'Enable sound' : 'Mute sound';
    button.setAttribute('aria-label', button.title);
  };
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.code === 'KeyR') reset();
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      ring();
    }
  });
}

window.__bell = {
  reset,
  getState: () => ({
    ...state, last: state.last && { ...state.last }, time: state.step * STEP,
    handle: project(-1000 * RIG.cord), audio: audio.status, reduced: reduced.matches, inside,
  }),
};
if (!frozen) bind();
window.addEventListener('resize', resize);
document.fonts.ready.then(resize);
