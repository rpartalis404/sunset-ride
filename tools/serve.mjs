// A small static server that only this Mac can see. serve(folder, port) -> {url, close}. Port 0 picks a free one.
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {join, normalize, extname} from 'node:path';
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.m4a': 'audio/mp4'};
export async function serve(folder, port = 0) {
  const server = createServer(async (q, r) => {
    try {
      let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; const f = join(folder, p); if (!f.startsWith(folder)) throw 0;
      const s = await stat(f); r.setHeader('content-type', TYPES[extname(f)] ?? 'application/octet-stream'); r.setHeader('cache-control', /assets\//.test(p) ? 'public, max-age=31536000, immutable' : 'no-cache'); r.setHeader('content-length', s.size); r.end(await readFile(f));
    } catch { r.statusCode = 404; r.end('not here'); }
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok); });
  return {url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close(), server};
}
