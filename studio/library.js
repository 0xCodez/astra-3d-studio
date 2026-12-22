// Shared by the CLI, scene scaffolder and browser. Search never sends the brief to a server.
import atlas from './atlas/index.json' with { type: 'json' };
export const { chapters } = atlas;
const words = text => [...new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])];
const terms = chapters.map(c => words([c.id, c.work, c.shot, ...c.terms].join(' ')).filter(w => w.length >= 2 && !/^\d+$/.test(w)));
function similarity(a, b) {
  if (a === b) return 1;
  if (b.length < 3) return 0;
  return [b + 's', b + 'es', b + 'ing', b + 'ed'].includes(a) ? .85 : 0;
}

export function selectChapters(brief, limit = 3) {
  const tokens = words(brief);
  const weights = terms.map(keys => tokens.map(word => Math.max(0, ...keys.map(key => similarity(word, key)))));
  const rarity = tokens.map((word, j) => {
    const matches = weights.filter(w => w[j]).length;
    const scope = /^(?:materials?$|details?$|models?$)/.test(word) ? .3 : 1;
    return scope * (1 + Math.log((chapters.length + 1) / (1 + matches)));
  });
  // Prefer the construction study alongside the motion study when the object
  // is mentioned explicitly. A generic surface word can otherwise fill the list.
  const focus = {
    skiff: /^(?:boat|skiff|dinghy|canoe)s?$/,
    hull: /^(?:atlas|spaceships?|spacecraft|starships?|ships?)$/,
    wardrobe: /^(?:costume|character|clothing|garment|person)s?$/,
    ice: /^mountains?$/,
    surf: /^(?:sea|water)$/,
  };
  const used = new Set(), result = [];
  while (result.length < limit) {
    let best = -1, high = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (result.includes(chapters[i])) continue;
      const score = weights[i].reduce((sum, val, j) => sum + val * rarity[j] * (used.has(j) ? .3 : 1), 0);
      const subject = focus[chapters[i].id];
      const rank = score + (score && subject && tokens.some(word => subject.test(word)) ? 2.5 : 0);
      if (rank > high) { best = i; high = rank; }
    }
    if (best < 0) break;
    result.push(chapters[best]);
    weights[best].forEach((weight, j) => { if (weight) used.add(j); });
  }
  return result;
}

const filmLabels = {
  tide:'Tide Gauge', winter:'Long Winter', port:'Dry Dock', field:'The Receiver', scale:'Dragon Pass',
  skiff:'Loaded skiff, f112', paddle:'Paddle, f156', wake:'Wake, f300', passage:'Gorge, f000',
  enamel:'Cabin detail', 'atlas-model':'GLB, studio light', 'skiff-model':'GLB, studio light',
};
export function caption(file) {
  const stem = file.split('/').pop().split('.')[0];
  if (filmLabels[stem]) return filmLabels[stem];
  const [name, version] = stem.split('-');
  const phase = ({early:'first study', trial:'revised study'})[version] || 'film';
  return name[0].toUpperCase() + name.slice(1) + ' · ' + phase;
}
