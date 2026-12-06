// Online multiplayer HTTP API client with localStorage session restore

const SESSION_KEY = 'castle-combo.online.session.v1';

function getApiBase() {
  const meta = document.querySelector('meta[name="room-server"]');
  const configured = meta?.getAttribute('content')?.trim() || '';
  if (configured) return configured.replace(/\/+$/, '');
  return '';
}

export function loadOnlineSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data && data.roomId && data.token) return data;
  } catch {
    // ignore
  }
  return null;
}

export function saveOnlineSession(roomId, token, name) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ roomId, token, name, savedAt: Date.now() }));
  } catch {
    // ignore
  }
}

export function clearOnlineSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

async function apiRequest(path, { method = 'GET', body = null, token = '' } = {}) {
  const headers = {};
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const resp = await fetch(`${getApiBase()}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  let data = null;
  try {
    data = await resp.json();
  } catch {
    data = null;
  }
  if (!resp.ok) {
    const err = new Error(data?.error || `请求失败（HTTP ${resp.status}）`);
    err.status = resp.status;
    throw err;
  }
  return data;
}

export async function checkOnlineHealth() {
  return apiRequest('/api/health');
}

export async function createOnlineRoom(name, expansions = { oubliette: false }) {
  return apiRequest('/api/rooms', { method: 'POST', body: { name, expansions } });
}

export async function joinOnlineRoom(roomId, name) {
  return apiRequest(`/api/rooms/${encodeURIComponent(roomId)}/join`, {
    method: 'POST',
    body: { name },
  });
}

export async function fetchOnlineRoom(roomId, token, since = null) {
  const qs = since !== null ? `?since=${encodeURIComponent(since)}` : '';
  return apiRequest(`/api/rooms/${encodeURIComponent(roomId)}${qs}`, {
    method: 'GET',
    token,
  });
}

export async function roomPost(roomId, endpoint, token, body = {}) {
  return apiRequest(`/api/rooms/${encodeURIComponent(roomId)}/${endpoint}`, {
    method: 'POST',
    token,
    body,
  });
}

export function buildInviteUrl(roomId, publicOrigin = '') {
  const base = publicOrigin || `${window.location.origin}${window.location.pathname}`;
  const url = new URL(base);
  url.searchParams.set('room', roomId);
  return url.toString();
}
