import { posix as path } from 'node:path';

// Only literal destinations in the formats used by this project. Never load
// application modules, execute sample code or follow a URL on the network.
function markup(file, text) {
  if (file.endsWith('.md')) {
    let fence;
    text = text.split('\n').map(line => {
      const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1];
      if (fence) {
        if (marker?.startsWith(fence)) fence = undefined;
        return '';
      }
      if (marker) {
        fence = marker;
        return '';
      }
      if (/^ {0,3}#{1,6}\s/.test(line)) return line.replace(/\x60/g, '');
      return line.replace(/(\x60+).*?\1/g, '');
    }).join('\n');
  }
  return text.replace(/<!--[\s\S]*?-->/g, block => block.replace(/[^\n]/g, ''));
}

function anchors(file, text) {
  const ids = new Set();
  for (const tag of text.matchAll(/<[a-z][^>]*?\s(?:id|name)=["']([^"']+)["']/gi)) ids.add(tag[1]);
  if (!file.endsWith('.md')) return ids;
  for (const match of text.matchAll(/^ {0,3}#{1,6}[ \t]+(.+)$/gm)) {
    const slug = match[1].trim().toLowerCase().replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '').replaceAll(' ', '-');
    let unique = slug;
    for (let suffix = 1; ids.has(unique); suffix++) unique = slug + '-' + suffix;
    ids.add(unique);
  }
  return ids;
}

function references(file, text, visit) {
  function scan(pattern, localOnly = false) {
    for (const match of text.matchAll(pattern)) {
      const url = match[1] ?? match[2];
      if (!localOnly || /^\.{0,2}\//.test(url)) visit(match.index, url);
    }
  }
  if (file.endsWith('.md')) {
    // Inline images, links (including linked images), and reference definitions.
    scan(/(?:\]\(\s*|^ {0,3}\[[^\]\n]+\]:[ \t]*)(?:<([^>\n]+)>|((?:[^\s()\\]|\\.|(?:\([^()\n]*\)))+))/gm);
  }
  if (/\.(md|html|svg)$/.test(file)) {
    for (const tag of text.matchAll(/<(?:a|img|link|script|video|audio|source|iframe|use|image)\b[^>]*>/gi)) {
      for (const attr of tag[0].matchAll(/\s(src|href|poster|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
        const url = attr[2] ?? attr[3] ?? attr[4];
        if (attr[1].toLowerCase() === 'srcset' && !url.startsWith('data:')) {
          for (const entry of url.split(',')) visit(tag.index, entry.trim().split(/\s/)[0]);
        } else visit(tag.index, url);
      }
    }
  }
  if (file.endsWith('.css')) scan(/(?:url\(\s*["']?|@import\s+["'])([^"')\s]+)/gi);
  if (/\.[cm]?js$/.test(file)) {
    scan(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"\n]+)['"]/g, true);
    if (/^(examples|templates)\//.test(file) || !file.includes('/')) {
      scan(/\bnew URL\(\s*['"]([^'"\n]+)['"]\s*,\s*import\.meta\.url/g);
    }
  }
}

export function checkLinks(files, documents, errors) {
  const pages = new Map();
  const sections = new Map();
  for (const [file, source] of documents) {
    if (/\.(md|html|svg)$/.test(file)) {
      const text = markup(file, source);
      pages.set(file, text);
      sections.set(file, anchors(file, text));
    } else if (/\.(css|[cm]?js)$/.test(file)) pages.set(file, source);
  }
  const directories = new Set(['.']);
  for (const file of files) {
    let parent = path.dirname(file);
    while (!directories.has(parent)) {
      directories.add(parent);
      parent = path.dirname(parent);
    }
  }
  let count = 0;
  for (const [file, text] of pages) {
    references(file, text, (index, url) => {
      if (!url || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return;
      const report = message => errors.push(file + ':' + text.slice(0, index).split('\n').length + ' ' + message);
      const [address, fragment] = url.split('#');
      let target, id;
      try {
        target = decodeURIComponent(address.split('?')[0]).replace(/\\([()])/g, '$1');
        id = decodeURIComponent(fragment ?? '');
      } catch {
        return report('invalid URL encoding in local link');
      }
      count++;
      const source = file.endsWith('.html') && file.startsWith('public/') ? file.slice('public/'.length) : file;
      let dest = !target ? file : path.join(target.startsWith('/') ? '.' : path.dirname(source), target);
      dest = dest.replace(/\/$/, '');
      if (!dest) dest = '.';
      if (dest === '..' || dest.startsWith('../')) return report('link leaves the repository');
      // Vite exposes public/ at the site root, including the static architecture map.
      if (file.endsWith('.html') && !files.has(dest) && !directories.has(dest)) {
        const asset = path.join('public', dest);
        if (files.has(asset) || directories.has(asset)) dest = asset;
      }
      if (directories.has(dest)) {
        if (file.endsWith('.md') && !id) return;
        const readme = path.join(dest, 'README.md');
        dest = file.endsWith('.md') && files.has(readme) ? readme : path.join(dest, 'index.html');
      }
      if (!files.has(dest)) report('missing local target ' + JSON.stringify(dest));
      else if (id && sections.has(dest) && !sections.get(dest).has(id)) {
        report('missing anchor ' + JSON.stringify(dest + '#' + id));
      }
    });
  }
  return count;
}
