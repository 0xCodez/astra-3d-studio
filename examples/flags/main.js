import { MathUtils } from 'three';
import { HOUSES } from './tokens.js';
import { display } from './display.js';

const { clamp, lerp, smoothstep, euclideanModulo } = MathUtils;
const $ = query => document.querySelector(query);
const params = new URLSearchParams(location.search);
const number = (name, fallback) => {
  const value=params.get(name);
  return value?.trim() && Number.isFinite(Number(value)) ? Number(value) : fallback;
};
const pick = (name, options, fallback) => options.includes(params.get(name)) ? params.get(name) : fallback;
const TIMELINE = { loop: 12, lens: .61, maxStep: .105 };
const LENSES = {
  full:   { x: 0, y: .05, z: -.046, yaw: .133, pitch: -.054, span: 3.03, minWidth: 1.62, rowWidth: 5.36, macro: 0 },
  detail: { x: -.014, y: .14, z: .081, yaw: -.473, pitch: .131, span: .832, minWidth: .828, rowWidth: .828, macro: 1 },
  loops:  { x: .215, y: 1.211, z: .01, yaw: .575, pitch: .117, span: .583, minWidth: .561, rowWidth: .561, macro: .85 },
};
const canvas = $('#scene');
const slider = $('#wind');
const clean = params.get('ui') === '0';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const frozen = Number.isFinite(number('t', NaN));
const state = {
  view: pick('view', Object.keys(LENSES), 'full'),
  pass: pick('pass', ['final','clay','wire'], 'final'),
  house: pick('house', HOUSES.map(h => h.name), 'sun'),
  wind: clamp(Math.round(number('wind', 62)), 0, 100),
  cycle: euclideanModulo(number('t',0), TIMELINE.loop) / TIMELINE.loop,
  held: frozen || reduced.matches,
};
window.__frameReady = false;

function begin() {
  const scene = display(canvas, number('seed', 1931) >>> 0);
  let frame = 0, lastTick = 0, width, height, top, bottom;
  let adjusted = true, animation;
  let lens = { ...LENSES[state.view] }, zoom = 1;
  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function updateUI() {
    $('header').hidden = $('.controls').hidden = clean;
    for (const type of ['house','view','pass']) {
      for (const button of document.querySelectorAll('[data-'+type+']')) {
        button.setAttribute('aria-pressed',button.dataset[type] === state[type]);
        if (type === 'house') button.disabled = state.pass !== 'final';
      }
    }
    slider.value = state.wind;
    const value = state.wind ? state.wind+'%' : 'Calm';
    slider.setAttribute('aria-valuetext',value);
    slider.style.setProperty('--fill',state.wind+'%');
    $('output').value = value;
    const play = $('#play');
    const stopped = state.held || !state.wind;
    const action = stopped ? 'Play motion' : 'Pause motion';
    play.setAttribute('aria-label',action);
    play.title = action + ' (Space)';
    play.classList.toggle('paused',stopped);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    // Use the measured overlay bounds. The point and support stay above
    // the controls even on a short landscape phone.
    top = bottom = 0;
    if (!clean) {
      top = $('header').getBoundingClientRect().bottom + 4;
      bottom = height - $('.controls').getBoundingClientRect().top + 5;
    }
    scene.resize(width,height);
    adjusted = true;
    request();
  }
  function draw(stamp) {
    frame = 0;
    if (!width || !height || scene.lost()) return;
    const moving = state.wind > 0 && !state.held;
    if (moving && lastTick) {
      const dt = Math.max(0, Math.min(TIMELINE.maxStep,(stamp-lastTick)/1000));
      state.cycle = (state.cycle+dt/TIMELINE.loop) % 1;
    }
    lastTick = moving ? stamp : 0;
    if (animation) {
      const { from, to, at } = animation;
      const blend = reduced.matches ? 1 : smoothstep((stamp-at)/1000,0,TIMELINE.lens);
      for (const property of Object.keys(to)) {
        lens[property] = lerp(from[property],to[property],blend);
      }
      if (blend >= 1) animation = null;
      adjusted = true;
    }
    const open = Math.max(.21*height, height - top - bottom);
    // Landscape includes all three standards. Portrait favours the centre house.
    const minWidth = width >= height ? lens.rowWidth : lens.minWidth;
    const span = Math.max(lens.span * height/open, minWidth * height/width) / zoom;
    scene.render({ ...lens, span, offset:(bottom-top)/(2*height) },state,adjusted);
    adjusted = false;
    window.__frameReady = true;
    if (moving || animation) request();
  }
  function hold() {
    if (!state.wind) {
      state.wind = 62;
      state.held = false;
    } else state.held = !state.held;
    lastTick = 0;
    updateUI();
    request();
  }
  function select(view) {
    state.view = view;
    const from = { ...lens,span:lens.span/zoom,minWidth:lens.minWidth/zoom,rowWidth:lens.rowWidth/zoom };
    animation = { from, to:LENSES[view], at:performance.now() };
    zoom = 1;
    $('#reset').hidden = true;
    updateUI();
    request();
  }
  function orbit(dx,dy,ratio=1) {
    animation = null;
    lens.yaw = clamp(lens.yaw+dx,-1.14,1.14);
    lens.pitch = clamp(lens.pitch+dy,-.65,.64);
    zoom = clamp(zoom*ratio,.82,state.view==='detail'?1.92:2.29);
    $('#reset').hidden = false;
    adjusted = true;
    request();
  }
  $('#play').addEventListener('click',hold);
  $('#reset').addEventListener('click',()=>select('full'));
  $('main').addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    const {view,pass,house} = button.dataset;
    if (view) return select(view);
    if (pass) {state.pass=pass;adjusted=true}
    if (house) state.house=house;
    updateUI();
    request();
  });
  slider.addEventListener('input',()=>{
    state.wind = slider.valueAsNumber;
    updateUI();
    request();
  });
  const pointers = new Map();
  function pinch() {
    const [a,b] = pointers.values();
    return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }
  canvas.addEventListener('pointerdown',event=>{
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,event);
  });
  canvas.addEventListener('pointermove',event=>{
    const before = pointers.get(event.pointerId);
    if (!before) return;
    const distance = pointers.size === 2 ? pinch() : 0;
    pointers.set(event.pointerId,event);
    if (distance) orbit(0,0,pinch()/distance);
    else if (pointers.size===1) orbit((before.clientX-event.clientX)*.0053,(event.clientY-before.clientY)*.0044);
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(event,e=>pointers.delete(e.pointerId));
  }
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    orbit(0,0,Math.exp(-clamp(event.deltaY,-168,168)*.00151));
  },{passive:false});
  window.addEventListener('keydown',event=>{
    if (event.altKey || event.metaKey || event.ctrlKey || event.target===slider) return;
    if (event.key===' ' && event.target instanceof HTMLButtonElement) return;
    const lensOrder = Object.keys(LENSES);
    const controls = {
      arrowleft:()=>orbit(-.076,0),arrowright:()=>orbit(.076,0),
      arrowup:()=>orbit(0,.05),arrowdown:()=>orbit(0,-.05),
      '+':()=>orbit(0,0,1.1),'=':()=>orbit(0,0,1.1),'-':()=>orbit(0,0,1/1.1),
      d:()=>select(lensOrder[(lensOrder.indexOf(state.view)+1)%lensOrder.length]),
      home:()=>select('full'),' ':hold,
    };
    const key = event.key.toLowerCase();
    if (!Object.hasOwn(controls,key)) return;
    event.preventDefault();
    if (!event.repeat || !['home','d',' '].includes(key)) controls[key]();
  });
  document.addEventListener('visibilitychange',()=>{lastTick=0;request()});
  reduced.addEventListener('change',()=>{
    if (reduced.matches) {state.held=true;updateUI();request()}
  });
  canvas.addEventListener('webglcontextlost',()=>{window.__frameReady=false});
  canvas.addEventListener('webglcontextrestored',resize);
  updateUI();
  new ResizeObserver(resize).observe(canvas);
  resize();
}
try {
  begin();
} catch (error) {
  $('header').hidden = $('.controls').hidden = true;
  $('#error').hidden = false;
  throw error;
}
