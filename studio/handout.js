import { caption, selectChapters } from './library.js';

const site = 'https://0xcodez.github.io/astra-3d-studio/';
const sources = 'https://github.com/0xCodez/astra-3d-studio/blob/main/studio/atlas/';

function studies(idea) {
  return selectChapters(idea).map(c => ({
    title: c.title,
    shot: c.work + '  /  ' + c.shot,
    steps: [c.compare, c.observe, c.build, c.reject],
    labels: ['Compare', 'Observe', 'Build', 'Test'],
    frames: c.assets.filter(f => f.endsWith('.jpg')),
    links: [
      ['Study', site + 'atlas/?study=' + c.id],
      ...c.references.map(r => [r.label, r.url]),
      ...c.code.map(k => [k.function + '()', sources + k.file]),
      ...c.assets.filter(f => !f.endsWith('.jpg')).map(f => [f.split('/').pop(), site + 'studio/atlas/' + f]),
    ],
  }));
}

export function briefText(idea, instruction) {
  const lines = [instruction, ''];
  for (const study of studies(idea)) {
    lines.push('# ' + study.title, study.shot, '',
      ...study.steps.map((s, i) => study.labels[i] + ' · ' + s),
      ...study.links.map(([name, url]) => name + ' · ' + url),
      ...study.frames.map(f => caption(f) + ' · ' + site + 'studio/atlas/' + f), '');
  }
  return lines.join('\n');
}

export function saveBrief(idea, instruction) {
  const text = briefText(idea, instruction);
  const a = document.createElement('a');
  a.download = 'Astra-3D-Studio-brief.txt';
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

const element = (tag, text) => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  return e;
};

// The print tree contains trusted catalogue images and text nodes only. The scene
// description never enters a URL, HTML parser or persistent browser storage.
export async function preparePrint(idea, instruction) {
  const output = element('section');
  output.id = 'print-brief';
  const cover = element('article');
  cover.append(element('h1', 'Astra 3D Studio'), element('pre', instruction));
  output.append(cover);
  for (const study of studies(idea)) {
    const sheet = element('article');
    const layout = element('div');
    layout.className = 'plates';
    for (const file of study.frames) {
      const image = new Image();
      image.src = './studio/atlas/' + file;
      image.alt = caption(file);
      const figure = element('figure');
      figure.append(image, element('figcaption', caption(file)));
      layout.append(figure);
    }
    sheet.append(element('small', study.shot), element('h1', study.title), layout);
    for (const [i, text] of study.steps.entries()) {
      const p = element('p');
      p.append(element('strong', study.labels[i] + '  '), text);
      sheet.append(p);
    }
    const links = element('nav');
    for (const [text, href] of study.links) {
      const link = element('a', text + ' ↗');
      link.href = href;
      links.append(link);
    }
    sheet.append(links);
    output.append(sheet);
  }
  await Promise.all([...output.querySelectorAll('img')].map(img => img.decode()));
  return output;
}
