import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { extname, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const prefix = '/astra-3d-studio/';
const output = fileURLToPath(new URL('../dist/', import.meta.url));
const media = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json',
  '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp',
};

// A project site has no access to /assets on the host. Serving the real
// directory without HTML fallback catches both broken routes and asset URLs.
export async function serveBuild(folder = output) {
  const root = await realpath(folder).catch(error => {
    throw new Error('Build the site first with npm run build. Missing ' + folder, { cause: error });
  });
  const server = createServer(async (request, response) => {
    const end = status => response.writeHead(status).end();
    if (!['GET', 'HEAD'].includes(request.method)) return end(405);
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      if (!url.pathname.startsWith(prefix)) return end(404);
      const name = decodeURIComponent(url.pathname.slice(prefix.length));
      if (name.includes('\\') || name.includes('\0') || name.split('/').includes('..')) return end(404);
      const target = resolve(root, name + (url.pathname.endsWith('/') ? 'index.html' : ''));
      const file = await realpath(target);
      const path = relative(root, file);
      if (isAbsolute(path) || path.startsWith('..') || !(await stat(file)).isFile()) return end(404);
      const body = await readFile(file);
      response.writeHead(200, {
        'Content-Type': media[extname(file)] ?? 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
      });
      response.end(request.method === 'HEAD' ? undefined : body);
    } catch (error) {
      end(error instanceof URIError || ['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    base: new URL('http://127.0.0.1:' + server.address().port + prefix),
    close: () => new Promise(done => {
      server.close(done);
      server.closeAllConnections();
    }),
  };
}

export function openSite(url = process.env.ASTRA_URL) {
  if (!url) return serveBuild();
  const base = new URL(url);
  if (!['http:', 'https:'].includes(base.protocol) || base.search || base.hash || base.username || base.password) {
    throw new Error('Use a plain HTTP or HTTPS project URL for ASTRA_URL.');
  }
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return { base, close() {} };
}
