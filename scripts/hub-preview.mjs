// Local zqlab Hub preview server: serves ../game-pages at / and ../castle-combo/dist at /castle-combo/
// Proxies /api/* to the Castle Combo room server on 127.0.0.1:8779
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.HUB_PORT ?? 8781);
const API_ORIGIN = process.env.CC_API_ORIGIN ?? 'http://127.0.0.1:8779';
const rootDir = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const gamePagesDir = resolve(rootDir, 'game-pages');
const castleDistDir = resolve(rootDir, 'castle-combo/dist');
const splendorDistDir = resolve(rootDir, 'splendor/dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function safeJoin(base, rel) {
  const clean = normalize('/' + rel).replace(/^\/+/, '');
  const full = resolve(base, clean);
  if (!full.startsWith(base)) return null;
  return full;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

    // Proxy /api/* to Castle Combo room server
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const upstream = await fetch(`${API_ORIGIN}${url.pathname}${url.search}`, {
        method: req.method,
        headers: {
          ...(req.headers['content-type'] ? { 'content-type': req.headers['content-type'] } : {}),
          ...(req.headers.authorization ? { authorization: req.headers.authorization } : {}),
        },
        body,
      });
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(buf);
      return;
    }

    let filePath = null;
    if (url.pathname === '/castle-combo') {
      res.writeHead(302, { Location: '/castle-combo/' });
      res.end();
      return;
    } else if (url.pathname.startsWith('/castle-combo/')) {
      const rel = url.pathname.slice('/castle-combo/'.length) || 'index.html';
      filePath = safeJoin(castleDistDir, rel);
    } else if (url.pathname === '/splendor') {
      res.writeHead(302, { Location: '/splendor/' });
      res.end();
      return;
    } else if (url.pathname.startsWith('/splendor/')) {
      const rel = url.pathname.slice('/splendor/'.length) || 'index.html';
      filePath = safeJoin(splendorDistDir, rel);
    } else {
      const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      filePath = safeJoin(gamePagesDir, rel);
    }

    if (!filePath) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const data = await readFile(filePath);
    const mime = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (err) {
    res.writeHead(err?.code === 'ENOENT' ? 404 : 500);
    res.end(err?.code === 'ENOENT' ? 'Not Found' : 'Internal Error');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`zqlab Hub local preview listening on http://127.0.0.1:${PORT}/`);
});
