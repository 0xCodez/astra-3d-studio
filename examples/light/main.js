import { MathUtils } from 'three';
import { createStudio } from './studio.js';

const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const number = (name, fallback) => {
  const text = params.get(name);
  return text && Number.isFinite(Number(text)) ? Number(text) : fallback;
};
const { clamp, lerp, smoothstep } = MathUtils;
const clean = params.get('ui') === '0';
const canvas = $('#scene');
const controls = $('.controls');
const slider = $('#roughness');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const TIMELINE = {
  orbit: 16, camera: .66, daylight: .6, switch: .07,
  peakPull: .08, release: .17, warm: .29, settle: .84, swing: 1.32,
};
const LIMITS = { minPitch: -.105, maxPitch: .57, yaw: .78, near: 2.3, far: .74 };
const phase = number('t', 0) % TIMELINE.orbit / TIMELINE.orbit;
const initialYaw = .13 + .29 * Math.sin(phase * Math.PI * 2);
const LENSES = {
  full:   { focus: [0, .201, 0], height: .499, pitch: .148, yaw: initialYaw },
  detail: { focus: [.066, .190, .035], height: .221, pitch: -.06, yaw: initialYaw - .54 },
  foot:   { focus: [.003, .046, .014], height: .166, pitch: .285, yaw: initialYaw + .18 },
};
const state = {
  pass: ['clay', 'wire'].includes(params.get('pass')) ? params.get('pass') : 'final',
  room: params.get('room') === 'day' ? 'day' : 'dusk',
  power: params.get('power') !== '0',
  roughness: clamp(number('roughness', .31), 0, 1),
  view: Object.hasOwn(LENSES, params.get('view')) ? params.get('view') : 'full',
};
document.body.classList.toggle('clean', clean);
window.__frameReady = false;

function start() {
  const studio = createStudio(canvas, number('seed', 1931) >>> 0);
  let width, height, top, bottom;
  let lens = LENSES[state.view];
  let day = Number(state.room === 'day');
  let power = Number(state.power);
  let zoom = 1, yaw = 0, pitch = 0;
  let cameraMove, roomMove, chainMove, frame;

  function updateControls() {
    const brightGlass = state.view === 'detail' && state.power;
    document.body.classList.toggle('ink', state.pass === 'final' && (state.room === 'day' || brightGlass));
    $('#detail span').textContent = state.view === 'full' ? 'Detail' : 'Full view';
    $('#detail').setAttribute('aria-pressed', state.view !== 'full');
    $('#power').setAttribute('aria-pressed', state.power);
    for (const button of document.querySelectorAll('[data-room]')) {
      button.setAttribute('aria-pressed', button.dataset.room === state.room);
    }
    for (const button of document.querySelectorAll('[data-pass]')) {
      button.setAttribute('aria-pressed', button.dataset.pass === state.pass);
    }
    for (const input of document.querySelectorAll('#room button, #power, #roughness')) {
      input.disabled = state.pass !== 'final';
    }
    slider.value = state.roughness;
    slider.style.setProperty('--progress', (state.roughness * 100) + '%');
    $('#value').value = state.roughness.toFixed(2);
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    // Reserve the actual interface area so the foot clears the strip.
    top = bottom = .044 * height;
    if (!clean) {
      if (width / height < .88) top = $('header').getBoundingClientRect().bottom + 13;
      bottom = height - controls.getBoundingClientRect().top + .013 * height;
    }
    studio.resize(width, height);
    requestFrame();
  }

  function draw(timestamp) {
    frame = 0;
    if (studio.contextLost()) return;
    const age = tween => reducedMotion.matches ? Infinity : Math.max(0, .001 * (timestamp - tween.start));
    if (cameraMove) {
      const { from, to } = cameraMove;
      const mix = smoothstep(age(cameraMove), 0, TIMELINE.camera);
      lens = {
        focus: from.focus.map((n, i) => lerp(n, to.focus[i], mix)),
        height: lerp(from.height, to.height, mix), pitch: lerp(from.pitch, to.pitch, mix),
        yaw: lerp(from.yaw, to.yaw, mix),
      };
      if (mix === 1) cameraMove = null;
    }
    if (roomMove) {
      const mix = smoothstep(age(roomMove), 0, TIMELINE.daylight);
      day = lerp(roomMove.from, Number(state.room === 'day'), mix);
      if (mix === 1) roomMove = null;
    }
    let swing = 0, pull = 0;
    if (chainMove) {
      const elapsed = age(chainMove);
      const mix = smoothstep(elapsed, TIMELINE.switch, TIMELINE.warm);
      power = lerp(chainMove.from, Number(state.power), mix);
      pull = smoothstep(elapsed, 0, TIMELINE.peakPull) * (1 - smoothstep(elapsed, TIMELINE.peakPull, TIMELINE.release));
      if (elapsed < TIMELINE.swing) {
        const swingTime = Math.max(0, elapsed - TIMELINE.peakPull);
        swing = .091 * Math.sin(8.55 * swingTime) * Math.exp(-2.4 * swingTime) *
          (1 - smoothstep(elapsed, TIMELINE.settle, TIMELINE.swing));
      } else chainMove = null;
    }
    const fit = Math.max(height / Math.max(1, height - top - bottom), .836 * height / width);
    studio.render({
      pass: state.pass, day, power, roughness: state.roughness, pull, swing,
      focus: lens.focus, height: lens.height * fit / zoom, offset: (top - bottom) / height,
      pitch: clamp(lens.pitch + pitch, LIMITS.minPitch, LIMITS.maxPitch),
      yaw: clamp(lens.yaw + yaw, -LIMITS.yaw, LIMITS.yaw),
    });
    window.__frameReady = true;
    if (cameraMove || roomMove || chainMove) requestFrame();
  }

  function switchLens(view) {
    cameraMove = {
      from: { ...lens, height: lens.height / zoom, pitch: lens.pitch + pitch, yaw: lens.yaw + yaw },
      to: LENSES[view], start: performance.now(),
    };
    state.view = view;
    zoom = 1;
    pitch = yaw = 0;
    $('#reset').hidden = true;
    updateControls();
    requestFrame();
  }
  function toggleDetail() {
    switchLens(state.view === 'full' ? 'detail' : 'full');
  }
  function togglePower() {
    if (state.pass !== 'final') return;
    chainMove = { from: power, start: performance.now() };
    state.power = !state.power;
    updateControls();
    requestFrame();
  }
  function orbit(dx, dy, factor = 1) {
    yaw = clamp(lens.yaw + yaw + dx, -LIMITS.yaw, LIMITS.yaw) - lens.yaw;
    pitch = clamp(lens.pitch + pitch + dy, LIMITS.minPitch, LIMITS.maxPitch) - lens.pitch;
    zoom = clamp(zoom * factor, LIMITS.far, LIMITS.near);
    $('#reset').hidden = false;
    requestFrame();
  }

  canvas.addEventListener('webglcontextlost', () => { window.__frameReady = false; });
  canvas.addEventListener('webglcontextrestored', () => {
    studio.restore();
    measure();
  });
  $('#power').addEventListener('click', togglePower);
  $('#detail').addEventListener('click', toggleDetail);
  $('#reset').addEventListener('click', () => switchLens('full'));
  slider.addEventListener('input', () => {
    state.roughness = slider.valueAsNumber;
    updateControls();
    requestFrame();
  });
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.room) {
      roomMove = { from: day, start: performance.now() };
      state.room = button.dataset.room;
    }
    if (button.dataset.pass) state.pass = button.dataset.pass;
    updateControls();
    requestFrame();
  });

  const touches = new Map();
  const pinch = () => {
    const [a, b] = touches.values();
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  };
  let tap;
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, event);
    tap = touches.size === 1 ? event : null;
  });
  canvas.addEventListener('pointermove', event => {
    const last = touches.get(event.pointerId);
    if (!last) return;
    const span = touches.size === 2 ? pinch() : 0;
    touches.set(event.pointerId, event);
    if (span) return orbit(0, 0, pinch() / span);
    if (tap && Math.hypot(tap.clientX - event.clientX, tap.clientY - event.clientY) < 5) return;
    tap = null;
    orbit((last.clientX - event.clientX) * .005, (event.clientY - last.clientY) * .004);
  });
  canvas.addEventListener('pointerup', event => {
    touches.delete(event.pointerId);
    if (tap && studio.hitsLamp(event.clientX * 2 / width - 1, 1 - event.clientY * 2 / height)) {
      togglePower();
    }
    tap = null;
  });
  canvas.addEventListener('pointercancel', event => { touches.delete(event.pointerId); tap = null; });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    orbit(0, 0, Math.exp(-clamp(event.deltaY, -160, 160) * .0014));
  }, { passive: false });

  window.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.target === slider) return;
    if (event.key === ' ' && event.target instanceof HTMLButtonElement) return;
    const actions = {
      ArrowLeft: () => orbit(-.065, 0), ArrowRight: () => orbit(.065, 0),
      ArrowUp: () => orbit(0, .05), ArrowDown: () => orbit(0, -.05),
      '+': () => orbit(0, 0, 1.1), '=': () => orbit(0, 0, 1.1), '-': () => orbit(0, 0, 1 / 1.1),
      Home: () => switchLens('full'), d: toggleDetail, D: toggleDetail, ' ': togglePower,
    };
    if (!Object.hasOwn(actions, event.key)) return;
    event.preventDefault();
    if (!event.repeat || !['Home', 'd', 'D', ' '].includes(event.key)) actions[event.key]();
  });
  updateControls();
  new ResizeObserver(measure).observe(canvas);
}

try {
  start();
} catch (error) {
  controls.hidden = true;
  $('header').hidden = true;
  $('#error').hidden = false;
  throw error;
}
