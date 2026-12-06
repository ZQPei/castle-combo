import { applyAction, createGame, normalizeExpansions, viewForPlayer } from './dist/engine/game.mjs';
import { chooseAIAction } from './dist/engine/ai.mjs';

export const roomLifetime = 24 * 60 * 60 * 1000;
const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const roomCodePattern = /^[A-HJ-NP-Z2-9]{6}$/;
export const roomRoute = /^\/api\/rooms\/([A-Za-z0-9]{6})(?:\/(join|config|reorder|kick|add-ai|remove-ai|leave|start|action|reset))?$/;

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function randomBytes(length) {
  return crypto.getRandomValues(new Uint8Array(length));
}

function randomToken(length = 24) {
  return btoa(String.fromCharCode(...randomBytes(length)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

export function newRoomId() {
  const bytes = randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  return code;
}

export function normalizeRoomCode(raw) {
  return String(raw ?? '').trim().toUpperCase();
}

export async function readJson(contentType, stream) {
  if (!contentType?.startsWith('application/json')) {
    throw new RequestError(415, '请求格式无效。');
  }
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  if (!stream) throw new RequestError(400, '请求格式无效。');
  for await (const chunk of stream) {
    size += chunk.byteLength;
    if (size > 16384) throw new RequestError(413, '请求体过大。');
    text += decoder.decode(chunk, { stream: true });
  }
  text += decoder.decode();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new RequestError(400, '请求 JSON 格式无效。');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new RequestError(400, '请求格式无效。');
  }
  return data;
}

function getOwnerId(room) {
  const human = room.members.find((m) => !m.isAI && m.id === room.ownerId);
  if (human) return human.id;
  const firstHuman = room.members.find((m) => !m.isAI);
  return firstHuman?.id ?? null;
}

function seatHuman(room, data) {
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  if (!name || [...name].length > 16 || /[\p{C}]/u.test(name)) {
    throw new RequestError(400, '请填写 1–16 个字符的昵称。');
  }
  if (room.members.some((m) => m.name === name)) {
    throw new RequestError(409, '房间里已有人使用这个昵称。');
  }
  const id = 'p' + room.nextMemberSeq++;
  const member = { id, name, isAI: false, difficulty: null, token: randomToken(24) };
  room.members.push(member);
  room.revision += 1;
  room.touched = Date.now();
  return member;
}

function runPendingAiTurns(room) {
  if (!room.game || room.game.phase === 'game-over') return;
  let guard = 0;
  while (room.game && room.game.phase !== 'game-over' && guard < 120) {
    const cur = room.game.players[room.game.currentPlayer];
    if (!cur || !cur.isAI) break;
    const aiAction = chooseAIAction(room.game, cur.difficulty || 'standard');
    if (!aiAction) break;
    room.game = applyAction(room.game, aiAction);
    room.revision += 1;
    guard += 1;
  }
}

function snapshot(room, member, publicOrigin = '') {
  const seatIndex = room.members.findIndex((m) => m.id === member.id);
  const ownerId = getOwnerId(room);
  return {
    roomId: room.id,
    revision: room.revision,
    status: room.game ? (room.game.phase === 'game-over' ? 'finished' : 'playing') : 'lobby',
    expansions: room.expansions,
    publicOrigin,
    you: {
      id: member.id,
      name: member.name,
      seatIndex,
      isOwner: ownerId === member.id,
    },
    members: room.members.map((m, idx) => ({
      id: m.id,
      name: m.name,
      isAI: m.isAI,
      difficulty: m.difficulty,
      seatIndex: idx,
      isOwner: ownerId === m.id,
    })),
    game: room.game ? viewForPlayer(room.game) : null,
  };
}

function authMember(room, authorization) {
  if (!authorization || !authorization.startsWith('Bearer ')) {
    throw new RequestError(401, '缺少身份凭证，请重新加入房间。');
  }
  const token = authorization.slice(7).trim();
  const member = room.members.find((m) => !m.isAI && m.token === token);
  if (!member) throw new RequestError(401, '身份凭证无效或已被移出房间。');
  return member;
}

export function createRoom(id, data, publicOrigin = '') {
  const room = {
    id,
    revision: 1,
    created: Date.now(),
    touched: Date.now(),
    nextMemberSeq: 1,
    ownerId: null,
    expansions: normalizeExpansions(data?.expansions),
    members: [],
    game: null,
  };
  const member = seatHuman(room, data);
  room.ownerId = member.id;
  return {
    room,
    body: {
      roomId: room.id,
      token: member.token,
      snapshot: snapshot(room, member, publicOrigin),
    },
  };
}

export function roomRequest(room, { method, endpoint, data, authorization, since, publicOrigin = '' }) {
  if (!room) throw new RequestError(404, '未找到该房间，可能已过期或房间码错误。');
  room.touched = Date.now();

  if (method === 'POST' && endpoint === 'join') {
    if (room.game) throw new RequestError(409, '对局已经开始，无法中途加入。');
    if (room.members.length >= 5) throw new RequestError(409, '房间已满（最多 5 人）。');
    const member = seatHuman(room, data);
    return {
      status: 200,
      body: {
        roomId: room.id,
        token: member.token,
        snapshot: snapshot(room, member, publicOrigin),
      },
    };
  }

  const member = authMember(room, authorization);
  const ownerId = getOwnerId(room);
  const isOwner = ownerId === member.id;

  if (method === 'GET' && !endpoint) {
    const sinceNum = since !== null && since !== '' ? Number(since) : null;
    if (Number.isFinite(sinceNum) && sinceNum === room.revision) {
      return { status: 200, body: { unchanged: true, revision: room.revision } };
    }
    return { status: 200, body: { unchanged: false, snapshot: snapshot(room, member, publicOrigin) } };
  }

  if (method !== 'POST') throw new RequestError(405, '请求方式无效。');

  if (endpoint === 'leave') {
    room.members = room.members.filter((m) => m.id !== member.id);
    if (room.ownerId === member.id) {
      room.ownerId = getOwnerId(room);
    }
    if (room.game) {
      const pIdx = room.game.players.findIndex((p) => p.id === member.id);
      if (pIdx >= 0) {
        room.game.players[pIdx].isAI = true;
        room.game.players[pIdx].difficulty = 'standard';
        room.game.players[pIdx].name = `${room.game.players[pIdx].name} (托管)`;
        runPendingAiTurns(room);
      }
    }
    room.revision += 1;
    return { status: 200, body: { left: true } };
  }

  if (endpoint === 'add-ai') {
    if (!isOwner) throw new RequestError(403, '只有房主可以添加 AI。');
    if (room.game) throw new RequestError(409, '对局已开始，无法调整席位。');
    if (room.members.length >= 5) throw new RequestError(409, '房间已满（最多 5 人）。');
    const diff = ['casual', 'standard', 'master'].includes(data?.difficulty) ? data.difficulty : 'standard';
    const aiCount = room.members.filter((m) => m.isAI).length + 1;
    const labelMap = { casual: '入门', standard: '标准', master: '大师' };
    const id = 'ai' + room.nextMemberSeq++;
    room.members.push({
      id,
      name: `${labelMap[diff]} AI #${aiCount}`,
      isAI: true,
      difficulty: diff,
      token: null,
    });
    room.revision += 1;
    return { status: 200, body: { snapshot: snapshot(room, member, publicOrigin) } };
  }

  if (endpoint === 'remove-ai' || endpoint === 'kick') {
    if (!isOwner) throw new RequestError(403, '只有房主可以移除成员。');
    if (room.game) throw new RequestError(409, '对局已开始，无法调整席位。');
    const targetId = String(data?.memberId || '');
    if (!targetId || targetId === member.id) throw new RequestError(400, '目标成员无效。');
    const before = room.members.length;
    room.members = room.members.filter((m) => m.id !== targetId);
    if (room.members.length === before) throw new RequestError(404, '未找到该成员。');
    room.revision += 1;
    return { status: 200, body: { snapshot: snapshot(room, member, publicOrigin) } };
  }

  if (endpoint === 'config') {
    if (!isOwner) throw new RequestError(403, '只有房主可以调整扩展设置。');
    if (room.game) throw new RequestError(409, '对局已开始，无法调整扩展设置。');
    room.expansions = normalizeExpansions(data?.expansions);
    room.revision += 1;
    return { status: 200, body: { snapshot: snapshot(room, member, publicOrigin) } };
  }

  if (endpoint === 'start') {
    if (!isOwner) throw new RequestError(403, '只有房主可以开始游戏。');
    if (room.game) throw new RequestError(409, '对局已经开始。');
    if (room.members.length < 2) throw new RequestError(400, '至少需要 2 名玩家（可添加 AI 补位）。');
    room.game = createGame({
      players: room.members.map((m) => ({
        id: m.id,
        name: m.name,
        isAI: m.isAI,
        difficulty: m.difficulty || 'standard',
      })),
      expansions: room.expansions,
    });
    room.revision += 1;
    runPendingAiTurns(room);
    return { status: 200, body: { snapshot: snapshot(room, member, publicOrigin) } };
  }

  if (endpoint === 'action') {
    if (!room.game || room.game.phase !== 'playing') {
      throw new RequestError(409, '当前没有进行中的对局。');
    }
    const curPlayer = room.game.players[room.game.currentPlayer];
    if (!curPlayer || curPlayer.id !== member.id) {
      throw new RequestError(403, '还没轮到你的回合。');
    }
    try {
      room.game = applyAction(room.game, data?.action);
    } catch (err) {
      throw new RequestError(400, err.message || '操作无效。');
    }
    room.revision += 1;
    runPendingAiTurns(room);
    return { status: 200, body: { snapshot: snapshot(room, member, publicOrigin) } };
  }

  if (endpoint === 'reset') {
    if (!isOwner) throw new RequestError(403, '只有房主可以重新开局。');
    room.game = null;
    room.revision += 1;
    return { status: 200, body: { snapshot: snapshot(room, member, publicOrigin) } };
  }

  throw new RequestError(404, '未知的房间操作。');
}
