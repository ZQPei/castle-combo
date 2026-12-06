import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import {
  createRoom,
  newRoomId,
  normalizeRoomCode,
  readJson,
  RequestError,
  roomLifetime,
  roomRequest,
  roomRoute,
} from './room-service.mjs';

const port = Number(process.env.PORT ?? 8779);
const host = process.env.BIND_HOST ?? '127.0.0.1';
const publicOrigin = process.env.PUBLIC_ORIGIN ? new URL(process.env.PUBLIC_ORIGIN).origin : '';
const rooms = new Map();
const roomLimit = 200;

const MEDIA = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

const SAFE_PATH_RE =
  /^(?:index\.html|style\.css|(?:app|audio|qr|online|i18n)\.mjs|engine\/[a-z]+\.mjs|assets\/(?:favicon\.png|(?:backs|portraits|cards|icons)\/[A-Za-z0-9_-]+\.(?:png|jpg|jpeg|webp|svg)))$/;

function json(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

async function handleApi(req, res, url) {
  const { method, headers } = req;
  if (method === 'GET' && url.pathname === '/api/health') {
    return json(res, 200, { online: true, publicOrigin, game: 'castle-combo' });
  }

  if (method === 'POST' && headers.origin) {
    const sameHost =
      headers.origin === 'https://' + headers.host ||
      headers.origin === 'http://' + headers.host ||
      (publicOrigin && headers.origin === publicOrigin);
    if (!sameHost) throw new RequestError(403, '请从游戏页面发起联机请求。');
  }

  if (method === 'POST' && url.pathname === '/api/rooms') {
    const data = await readJson(headers['content-type'], req);
    for (const [id, room] of rooms) {
      if (Date.now() - room.touched >= roomLifetime) rooms.delete(id);
    }
    if (rooms.size >= roomLimit) throw new RequestError(503, '当前房间数量已达上限，请稍后再试。');
    let id;
    do {
      id = newRoomId();
    } while (rooms.has(id));
    const { room, body } = createRoom(id, data, publicOrigin);
    rooms.set(id, room);
    return json(res, 201, body);
  }

  const match = roomRoute.exec(url.pathname);
  if (!match) throw new RequestError(404, '未找到该接口。');
  const id = normalizeRoomCode(match[1]);
  const endpoint = match[2];
  const data = method === 'POST' ? await readJson(headers['content-type'], req) : null;
  const result = roomRequest(rooms.get(id), {
    method,
    endpoint,
    data,
    authorization: headers.authorization,
    since: url.searchParams.get('since'),
    publicOrigin,
  });
  const current = rooms.get(id);
  if (current && current.members.length === 0) rooms.delete(id);
  return json(res, result.status, result.body);
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self' https://hub-api.zqlab.top https://avalon-api.zqlab.top; img-src 'self' data: https://zqlab.top https://zqpei.github.io; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  );

  try {
    const url = new URL(req.url || '/', `http://${host}:${port}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (!['GET', 'HEAD'].includes(req.method || '')) {
      throw new RequestError(405, '请求方式无效。');
    }

    // Local dev bridge: serve shared Board & Brew member SDK from sibling game-pages repo
    if (url.pathname === '/member-sdk.js') {
      const sdk = await readFile(new URL('../game-pages/member-sdk.js', import.meta.url));
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : sdk);
      return;
    }

    let rel = url.pathname.replace(/^\/castle-combo\/dist\//, '/').slice(1);
    if (!rel) rel = 'index.html';

    if (!SAFE_PATH_RE.test(rel)) {
      throw new RequestError(404, '未找到该资源。');
    }

    const content = await readFile(new URL('./dist/' + rel, import.meta.url));
    const ext = rel.split('.').pop();
    res.writeHead(200, {
      'Content-Type': MEDIA[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (err) {
    if (err instanceof RequestError) {
      return json(res, err.status, { error: err.message });
    }
    if (err?.code === 'ENOENT') {
      return json(res, 404, { error: '未找到该资源。' });
    }
    console.error('[castle-combo server]', err);
    return json(res, 500, { error: '服务器内部错误。' });
  }
});

server.listen(port, host, () => {
  console.log(`Castle Combo server listening on http://${host}:${port}`);
});
