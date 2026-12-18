import { createSubject } from './geometry.js';
import { createMaterials } from './materials.js';
import { DURATION, pose } from './motion.js';
import { inspect } from './qa.js';
import { createStage } from './stage.js';

const $ = selector => document.querySelector(selector);
const query = new URLSearchParams(location.search);
const clean = query.get('ui') === '0';
const sample = Number(query.get('t'));
const initial = Number.isFinite(sample) ? Math.max(0, sample) % DURATION : 0;
document.body.classList.toggle('clean', clean);
window.__frameReady = false;

function report(error) {
  window.__frameReady = false;
  $('#error').hidden = false;
  console.error(error);
}

function run() {
  const canvas = $('#scene');
  const subject = createSubject(createMaterials());
  const stage = createStage(canvas, subject);
  const buttons = document.querySelectorAll('[data-pass]');
  let pass = ['wire', 'clay'].includes(query.get('pass')) ? query.get('pass') : 'final';
  let seconds = initial;
  let playing = false;
  let epoch, frame;

  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = null;
    try {
      if (playing) seconds = (Math.max(0, now - epoch) / 1000) % DURATION;
      pose(subject, seconds);
      stage.paint(pass);
      window.__sceneQA = inspect({ subject, camera: stage.camera });
      if (!clean) {
        $('#ruler').style.width = stage.pixelsFor(.05) + 'px';
        $('#clock').textContent = seconds.toFixed(2) + ' s';
        $('#time').value = seconds;
      }
      window.__frameReady = true;
      if (playing) invalidate();
    } catch (error) {
      report(error);
    }
  }
  function playback(active) {
    playing = active;
    epoch = performance.now() - seconds * 1000;
    $('#play').textContent = playing ? 'Pause' : 'Play';
    invalidate();
  }
  function setPass(next) {
    window.__frameReady = false;
    pass = next;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', button.dataset.pass === pass);
    }
    invalidate();
  }
  for (const button of buttons) button.addEventListener('click', () => setPass(button.dataset.pass));
  $('#time').max = DURATION;
  $('#time').addEventListener('input', event => {
    seconds = Number(event.target.value);
    playback(false);
  });
  $('#play').addEventListener('click', () => playback(!playing));
  $('#reset').addEventListener('click', () => {
    seconds = initial;
    stage.controls.reset();
    playback(false);
  });
  canvas.addEventListener('keydown', event => {
    if (event.key === ' ') playback(!playing);
    else if (event.key === 'Home') $('#reset').click();
    else return;
    event.preventDefault();
  });
  stage.controls.addEventListener('change', invalidate);
  function resize() {
    const top = clean ? 0 : $('header').getBoundingClientRect().bottom * .75;
    const bottom = clean ? 0 : canvas.clientHeight - $('footer').getBoundingClientRect().top + 10;
    stage.resize(top, bottom);
    invalidate();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  setPass(pass);
}

try {
  run();
} catch (error) {
  report(error);
}
