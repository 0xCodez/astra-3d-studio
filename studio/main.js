// Astra 3D Studio landing page: study chooser, render passes, image viewer and brief builder.
// No network requests and no storage; everything here runs on the static page.

const REPO = 'https://github.com/0xCodez/astra-3d-studio';
const docs = name => `${REPO}/blob/main/docs/${name}.md`;

const STUDIES = [
  {
    name: 'Meridian<br>No. 7',
    discipline: 'Optics &amp; materials',
    caption: 'Follow the engraving around a brass field lens. Pick a surface to see how leather, glass and metal catch the same light.',
    spec: 'Blender Cycles · 73 meshes · 16 materials',
    launch: './examples/inspection/?model=lens',
    guide: docs('blender'),
    passes: [new URL('../gallery/blender/meridian.jpg', import.meta.url).href, new URL('../gallery/blender/meridian-clay.jpg', import.meta.url).href, new URL('../gallery/blender/meridian-wire.jpg', import.meta.url).href],
    alts: [
      'Brass field lens with a graduated aperture ring resting on walnut',
      'Clay pass showing slots, ridges and milled grooves',
      'Blue wireframe with the eleven iris leaves and lettering highlighted in copper',
    ],
  },
  {
    name: 'Vesper<br>opal lamp',
    discipline: 'Light',
    caption: 'Follow the highlight from 72 pressed ribs down to the rolled bronze rim. Switch the lamp off and the same ribs catch the window.',
    spec: 'Three.js · WebGL 2 · day and dusk rooms',
    launch: './examples/light/',
    guide: docs('light'),
    passes: [new URL('../gallery/light/hero.jpg', import.meta.url).href, new URL('../gallery/light/clay.jpg', import.meta.url).href, new URL('../gallery/light/wire.jpg', import.meta.url).href],
    alts: [
      'Vesper at dusk on honed charcoal stone',
      'Untextured lamp with clearly modelled ribs and foot',
      'Hidden-line view with visible profiles and a 50 mm ground grid',
    ],
  },
  {
    name: 'Valley Station<br>bell',
    discipline: 'Physics &amp; sound',
    caption: 'Pull the red cord. A coupled shell and clapper decide when the bell strikes, and every strike is synthesised from the impact.',
    spec: 'Three.js · coupled pendulum · Web Audio',
    launch: './examples/physics/',
    guide: docs('physics'),
    passes: [new URL('../gallery/physics/hero.jpg', import.meta.url).href, new URL('../gallery/physics/clay.jpg', import.meta.url).href, new URL('../gallery/physics/wire.jpg', import.meta.url).href],
    alts: [
      'Brass bell returning from a pull, with its cord, enamel yoke and walnut plinth',
      'Clay pass of the bell, yoke and plinth',
      'Wireframe of the bell mechanism',
    ],
  },
  {
    name: 'Silk<br>standards',
    discipline: 'Cloth &amp; motion',
    caption: 'Watch a gust run down the crimson flag. The point swings free, the spans between loops sag and the rivets stay put.',
    spec: 'Three.js · cloth · embroidered crests',
    launch: './examples/flags/',
    guide: docs('flags'),
    passes: [new URL('../gallery/flags/hero.jpg', import.meta.url).href, new URL('../gallery/flags/clay.jpg', import.meta.url).href, new URL('../gallery/flags/wire.jpg', import.meta.url).href],
    alts: [
      'Compass, Sun and Wings hanging in the arched gallery',
      'Three ivory flags in grazing light',
      'Cyan cloth coordinates and brass attachment profiles',
    ],
  },
  {
    name: 'Brass<br>gallery',
    discipline: 'Unreal Engine',
    caption: 'A one-metre brass clock under a stone arch, lit by three movable lights and built entirely by an editor script.',
    spec: 'Unreal Engine 5 · 124 mesh instances · 6 materials',
    launch: './examples/inspection/?model=hall',
    guide: docs('unreal'),
    passes: [new URL('../gallery/unreal/final.jpg', import.meta.url).href, new URL('../gallery/unreal/clay.jpg', import.meta.url).href, new URL('../gallery/unreal/wire.jpg', import.meta.url).href],
    alts: [
      'Brass clock under a stone arch in the Unreal gallery',
      'Clay pass of the Unreal gallery',
      'Wireframe of the Unreal gallery',
    ],
  },
];
const PASS_NAMES = ['Final', 'Clay', 'Wireframe'];

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const view = {
  number: $('#number'), discipline: $('#discipline'), name: $('#name'), caption: $('#caption'),
  launch: $('#launch'), guide: $('#guide'), spec: $('#spec'), render: $('#render'), announcement: $('#announcement'),
};
const state = { study: 0, pass: 0 };
const preloaded = new Set();

function preload(study) {
  for (const src of STUDIES[study].passes) {
    if (preloaded.has(src)) continue;
    preloaded.add(src);
    const image = new Image();
    image.src = src;
  }
}

function showImage() {
  const study = STUDIES[state.study];
  const src = study.passes[state.pass];
  if (view.render.getAttribute('src') === src) return;
  view.render.classList.add('fading');
  const next = new Image();
  next.src = src;
  const swap = () => {
    view.render.src = src;
    view.render.alt = study.alts[state.pass];
    view.render.classList.remove('fading');
  };
  next.decode ? next.decode().then(swap, swap) : (next.onload = swap);
}

function render({ announce = true } = {}) {
  const study = STUDIES[state.study];
  view.number.textContent = String(state.study + 1).padStart(2, '0');
  view.discipline.innerHTML = study.discipline;
  view.name.innerHTML = study.name;
  view.caption.textContent = study.caption;
  view.spec.textContent = study.spec;
  view.launch.href = study.launch;
  view.guide.href = study.guide;
  showImage();
  for (const button of $$('[data-study]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.study) === state.study));
  }
  for (const button of $$('[data-mode]')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.mode) === state.pass));
  }
  if (announce) {
    view.announcement.textContent = `${view.name.textContent}, ${PASS_NAMES[state.pass]} pass`;
  }
  preload(state.study);
  preload((state.study + 1) % STUDIES.length);
}

function selectStudy(index) {
  state.study = (index + STUDIES.length) % STUDIES.length;
  state.pass = 0;
  render();
}

for (const button of $$('[data-study]')) {
  button.addEventListener('click', () => selectStudy(Number(button.dataset.study)));
}
for (const button of $$('[data-mode]')) {
  button.addEventListener('click', () => { state.pass = Number(button.dataset.mode); render(); });
}
$('#prev').addEventListener('click', () => selectStudy(state.study - 1));
$('#forward').addEventListener('click', () => selectStudy(state.study + 1));

document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]')) return;
  if (event.target.closest('input, textarea, select')) return;
  if (event.key === 'ArrowRight') selectStudy(state.study + 1);
  else if (event.key === 'ArrowLeft') selectStudy(state.study - 1);
  else if (['1', '2', '3'].includes(event.key) && event.target.closest('.showcase')) {
    state.pass = Number(event.key) - 1;
    render();
  }
});

// Full-size viewer
const viewer = $('#viewer');
const large = $('#large');
$('#zoom').addEventListener('click', () => {
  large.src = view.render.src;
  large.alt = view.render.alt;
  viewer.showModal();
});
viewer.addEventListener('click', event => { if (event.target === viewer || event.target === large) viewer.close(); });

for (const dialog of $$('dialog')) {
  dialog.querySelector('.close')?.addEventListener('click', () => dialog.close());
}

// Brief builder
const brief = $('#brief');
const idea = $('#idea');
const engine = $('#engine');
const instruction = $('#instruction');
const hint = $('#hint');
const defaultHint = hint.textContent;

const ENGINE_STEPS = {
  'Three.js': [
    'Run `npm ci`, then `npm run brief -- "<idea>"`. It creates `work/<slug>/` from the scene template with a calibration gyroscope.',
    'Replace the calibration object with the requested subject. Keep `?t=`, `?pass=final|clay|wire` and `window.__frameReady` working.',
  ],
  Blender: [
    'Read `docs/blender.md` and start from the adapters in `adapters/blender/` (study, finishes, turning, bench, instrument).',
    'Build geometry and procedural materials by script, render final, clay and wireframe passes, and export a GLB for `examples/inspection/`.',
  ],
  'Unreal Engine': [
    'Read `docs/unreal.md`. Plan with `python3 -B adapters/unreal/bridge.py plan --full` before opening the editor.',
    'Create a fresh content-only project, build the map from an editor script, and export a GLB for `examples/inspection/`.',
  ],
};

function buildInstruction() {
  const text = idea.value.trim() || '<describe the scene>';
  const steps = [
    ...ENGINE_STEPS[engine.value].map(step => step.replace('<idea>', text.replace(/"/g, "'"))),
    'Agree on dimensions in metres, material slot names and moving pivots before splitting work between agents.',
    'Build everything in code: geometry, materials and light. Do not use generated images or downloaded art.',
    'Inspect real frames: three passes, a narrow phone view and the hardest camera angle. Fix the biggest mismatch and repeat.',
    'Record measurements and visual judgements separately in `QA.md`, then list what you would still improve.',
  ];
  return [
    `You are working in the Astra 3D Studio repository (${REPO}).`,
    '',
    `Scene: ${text}`,
    `Build in: ${engine.value}`,
    '',
    ...steps.map((step, index) => `${index + 1}. ${step}`),
  ].join('\n');
}

function refreshInstruction() { instruction.value = buildInstruction(); }

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  }
}

for (const button of $$('.open-brief')) {
  button.addEventListener('click', () => {
    refreshInstruction();
    hint.textContent = defaultHint;
    brief.showModal();
    idea.focus();
  });
}
idea.addEventListener('input', refreshInstruction);
engine.addEventListener('change', refreshInstruction);
brief.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault();
  refreshInstruction();
  hint.textContent = (await copy(instruction.value))
    ? 'Copied. Paste it into a coding agent with access to this repository.'
    : 'Copy failed. Open “See the full instruction” and copy it by hand.';
});

// Example brief on the page
const example = $('.copy-example');
example?.addEventListener('click', async () => {
  const text = document.querySelector('.terminal blockquote').textContent.trim();
  const label = example.lastChild;
  const ok = await copy(text);
  label.textContent = ok ? 'Copied' : 'Copy failed';
  setTimeout(() => { label.textContent = 'Copy'; }, 1600);
});

render({ announce: false });
