import { chapters, caption, selectChapters } from '../studio/library.js';
const $ = selector => document.querySelector(selector);
const root = '../studio/atlas/';
const source = 'https://github.com/0xCodez/astra-3d-studio/blob/main/studio/atlas/';
const number = n => String(n + 1).padStart(2, '0');
const search = $('#search');
let current = 0, angle = 0;

function link(text, href, download = false) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  if (download) a.download = '';
  return a;
}
function label(path) {
  if (path.endsWith('.mp4')) return '▶ 3s · sound';
  return caption(path);
}

function openMedia(i, play = false) {
  const c = chapters[current];
  const path = c.assets[i];
  const url = root + path;
  const screen = $('#screen');
  screen.querySelector('video')?.pause();
  const alt = c.work + ' · ' + label(path) + ' — ' + c.title;
  let el;
  if (path.endsWith('.mp4')) {
    el = document.createElement('video');
    el.controls = true;
    el.playsInline = true;
    el.src = url;
    el.poster = root + c.assets[0];
    el.setAttribute('aria-label', alt);
  } else {
    el = link('', url);
    el.target = '_blank';
    el.rel = 'noopener';
    const img = new Image();
    img.src = url;
    img.alt = alt;
    el.append(img);
    el.title = 'Open full frame';
  }
  screen.replaceChildren(el);
  angle = i;
  for (const [j, button] of [...$('#strip').children].entries()) {
    button.setAttribute('aria-pressed', String(j === i));
  }
  // Pause while reading, start playback only on an explicit media selection.
  if (play && el.tagName === 'VIDEO') el.play().catch(() => {});
}

function draw() {
  const c = chapters[current];
  const t = [c.compare, c.observe, c.build, c.reject];
  $('#title').textContent = c.title;
  document.title = $('#title').textContent + ' · Astra 3D Studio';
  $('#count').textContent = number(current) + ' / ' + chapters.length;
  $('#shot').textContent = c.work + '  /  ' + c.shot;
  for (const [i, id] of ['difference', 'look', 'build', 'check'].entries()) $('#' + id).textContent = t[i];
  if (c.id === 'hull') $('#difference').append(' Opus 5.5 built the first version. Opus 5.6 rebuilt the geometry under Astra’s direction. Astra assembled the shot. Camera, lighting and scenery changed too.');
  $('#strip').replaceChildren(...c.assets.filter(p => !p.endsWith('.glb')).map((file, i) => {
    const b = document.createElement('button');
    b.textContent = label(file);
    b.addEventListener('click', () => openMedia(i, true));
    return b;
  }));
  openMedia(angle);
  const extras = $('#extras');
  extras.replaceChildren();
  const model = c.assets.find(path => path.endsWith('.glb'));
  if (model) {
    const id = model.split('/')[1].split('.')[0];
    extras.append(link('Inspect in 3D ↗', '../examples/inspection/?model=' + id),
      link('Download GLB ↓', root + model, true));
  }
  if (c.assets.some(p => /-(early|trial)\./.test(p))) {
    const stem = c.assets.find(p => /-(early|trial)\./.test(p)).split('/')[1].split('-')[0];
    extras.append(link('Compare versions', root + 'compare.html?shot=' + stem));
  }
  if (c.assets.some(p => p.endsWith('.mp4'))) {
    const clip = c.assets.find(p => p.endsWith('.mp4'));
    extras.append(link('Download MP4 ↓', root + clip, true));
  }
  extras.append(link('Save study notes ↓', 'data:text/plain;charset=utf-8,' +
    encodeURIComponent(['Astra 3D Studio · ' + $('#title').textContent, c.work + ' · ' + c.shot,
      'https://0xcodez.github.io/astra-3d-studio/atlas/?study=' + c.id, '',
      t[0], '', t[1], '', t[2], '', t[3], '', c.search, ...c.references.map(r => r.label + ' · ' + r.url),
      ...c.code.map(k => k.function + '() · ' + source + k.file)].join('\n')), true));
  extras.lastElementChild.download = 'astra-' + c.id + '.txt';
  $('#query').textContent = c.search;
  $('#links').replaceChildren();
  const links = c.references.map(r => link(r.label + ' ↗', r.url));
  for (const k of c.code) links.push(link(k.function + '() · ' + k.file.split('/')[1], source + k.file));
  for (const a of links) {
    const li = document.createElement('li');
    li.append(a);
    $('#links').append(li);
  }
  $('#notes').open = false;
}

function list() {
  const matches = search.value.trim() ? selectChapters(search.value, chapters.length) : chapters;
  $('#empty').hidden = !!matches.length;
  $('#results').replaceChildren(...matches.map(c => {
    const i = chapters.indexOf(c);
    const a = link('', '?study=' + c.id);
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.src = root + c.assets[0];
    const meta = document.createElement('small');
    meta.textContent = number(i) + ' / ' + c.work;
    const name = document.createElement('span');
    name.textContent = c.title;
    if (i === current) a.setAttribute('aria-current', 'page');
    a.append(img, meta, name);
    a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      go(i);
      $('#title').focus({preventScroll:true});
      window.scrollTo({top:0, behavior:'instant'});
    });
    return a;
  }));
}

function go(index) {
  const next = (index + chapters.length) % chapters.length;
  if (current !== next) angle = 0;
  current = next;
  const url = '?study=' + chapters[current].id;
  history.pushState(null, '', url);
  refresh();
}
function refresh() {
  draw();
  list();
}
function fromURL() {
  const p = new URLSearchParams(location.search);
  current = Math.max(0, chapters.findIndex(c => c.id === p.get('study')));
  angle = 0;
  refresh();
}
$('#previous').onclick = () => go(current - 1);
$('#next').onclick = () => go(current + 1);
search.addEventListener('input', list);
window.addEventListener('popstate', fromURL);
fromURL();
