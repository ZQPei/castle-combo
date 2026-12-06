import { DurableObject } from 'cloudflare:workers';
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

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function errorResponse(error) {
  if (!(error instanceof RequestError)) {
    console.error('Castle Combo room service failed', error?.name || error);
    return json({ error: '联机服务暂时不可用。' }, 500);
  }
  return json({ error: error.message }, error.status);
}

function allowedOriginsFor(env) {
  const list = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (env.GAME_URL) {
    const primary = new URL(env.GAME_URL).origin;
    if (!list.includes(primary)) list.unshift(primary);
  }
  return list;
}

function publicGameUrl(env, origin) {
  if (origin && allowedOriginsFor(env).includes(origin)) {
    return new URL(new URL(env.GAME_URL).pathname, origin).href;
  }
  return env.GAME_URL || '';
}

function withCors(response, origin, allowed) {
  const headers = new Headers(response.headers);
  if (origin && (allowed.length === 0 || allowed.includes(origin))) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return new Response(response.body, { status: response.status, headers });
}

export class Room extends DurableObject {
  async fetch(request) {
    try {
      const url = new URL(request.url);
      const origin = request.headers.get('Origin') || '';
      const publicOrigin = publicGameUrl(this.env, origin);

      if (request.method === 'POST' && url.pathname === '/api/rooms') {
        const roomId = url.searchParams.get('id');
        const data = await readJson(request.headers.get('Content-Type'), request.body);
        const existing = await this.ctx.storage.get('room');
        if (existing && Date.now() - existing.touched < roomLifetime) {
          throw new RequestError(409, '房间号冲突，请重试。');
        }
        const { room, body } = createRoom(roomId, data, publicOrigin);
        await this.ctx.storage.put('room', room);
        await this.ctx.storage.setAlarm(Date.now() + roomLifetime);
        return json(body, 201);
      }

      const match = roomRoute.exec(url.pathname);
      if (!match) throw new RequestError(404, '未找到该接口。');
      const endpoint = match[2];
      const data = request.method === 'POST'
        ? await readJson(request.headers.get('Content-Type'), request.body)
        : null;

      let result;
      await this.ctx.blockConcurrencyWhile(async () => {
        const room = await this.ctx.storage.get('room');
        result = roomRequest(room, {
          method: request.method,
          endpoint,
          data,
          authorization: request.headers.get('Authorization'),
          since: url.searchParams.get('since'),
          publicOrigin,
        });
        if (room && room.members.length === 0) {
          await this.ctx.storage.deleteAll();
        } else if (room && request.method === 'POST') {
          await this.ctx.storage.put('room', room);
          await this.ctx.storage.setAlarm(Date.now() + roomLifetime);
        }
      });

      return json(result.body, result.status);
    } catch (error) {
      return errorResponse(error);
    }
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = allowedOriginsFor(env);
    if (request.method === 'OPTIONS') {
      return withCors(new Response(null, { status: 204 }), origin, allowed);
    }

    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/health') {
      return withCors(json({ online: true, game: 'castle-combo', publicOrigin: publicGameUrl(env, origin) }), origin, allowed);
    }

    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      const id = newRoomId();
      const stub = env.ROOMS.get(env.ROOMS.idFromName(id));
      const forwardUrl = new URL(request.url);
      forwardUrl.searchParams.set('id', id);
      const resp = await stub.fetch(new Request(forwardUrl, request));
      return withCors(resp, origin, allowed);
    }

    const match = roomRoute.exec(url.pathname);
    if (match) {
      const id = normalizeRoomCode(match[1]);
      const stub = env.ROOMS.get(env.ROOMS.idFromName(id));
      const resp = await stub.fetch(request);
      return withCors(resp, origin, allowed);
    }

    return withCors(json({ error: '未找到该接口。' }, 404), origin, allowed);
  },
};
