// Backend deployed on Railway (Swagger: https://musicjournal-production.up.railway.app/api-docs/#/)
// In Vite dev mode, `/api` is proxied to Railway in vite.config.js to avoid browser CORS blocks.
export const REMOTE_API_ORIGIN = 'https://musicjournal-production.up.railway.app';
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '/api' : `${REMOTE_API_ORIGIN}/api`);

function getAuthHeaders(contentType = 'application/json') {
  const token = localStorage.getItem('mj_token');
  const headers = {};
  if (contentType) headers['Content-Type'] = contentType;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function parseResponse(res) {
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    const code = json?.code || json?.error?.code;
    const msg = json?.message || json?.error?.message || `Request failed (${res.status})`;
    const err = new Error(code ? `${msg} (${code})` : msg);
    err.status = res.status;
    err.code = code;
    if (res.status === 429) {
      const retryAfter = res.headers.get('retry-after');
      if (retryAfter) err.retryAfter = retryAfter;
    }
    throw err;
  }

  return json;
}

export async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders('application/json'),
      ...(options.headers || {}),
    },
  });
  const json = await parseResponse(res);
  return json?.data !== undefined ? json.data : json;
}

export async function apiFormRequest(path, fields) {
  const body = new URLSearchParams();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      body.append(key, String(value));
    }
  });

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: getAuthHeaders('application/x-www-form-urlencoded'),
    body: body.toString(),
  });
  return parseResponse(res);
}

export function normalizeSpotifyAlbum(raw) {
  const artists = Array.isArray(raw?.artists)
    ? raw.artists.filter(Boolean).map((artist) => ({
        artistId: artist.artistId || '',
        name: artist.name || '',
      }))
    : [];

  return {
    id: raw.albumId,
    albumId: raw.albumId,
    title: raw.name || 'Untitled Album',
    artistId: artists[0]?.artistId || '',
    artistName: artists.map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Artist',
    artists,
    coverUrl: raw.imageUrl || '',
    releaseDate: raw.releaseDate || '',
    albumType: raw.albumType || 'album',
    totalTracks: typeof raw.totalTracks === 'number' ? raw.totalTracks : null,
    spotifyUrl: raw.spotifyUrl || '',
  };
}

// --- Live Backend Endpoints (MusicJournal API v0.1.0) ---

export async function checkApiHealth() {
  const res = await fetch(`${API_BASE_URL}/health`);
  return parseResponse(res);
}

export async function registerUser({ username, password, displayName }) {
  return apiFormRequest('/auth/register', { username, password, displayName });
}

export async function loginUser({ username, password }) {
  return apiFormRequest('/auth/login', { username, password });
}

export async function searchAlbums({ q, type = 'all', limit = 10, offset = 0, signal } = {}) {
  const trimmed = typeof q === 'string' ? q.trim() : '';
  const params = new URLSearchParams({
    q: trimmed,
    type,
    limit: String(limit),
    offset: String(offset),
  });

  const res = await fetch(`${API_BASE_URL}/albums/search?${params.toString()}`, { signal });
  const json = await parseResponse(res);
  const items = Array.isArray(json?.data?.albums) ? json.data.albums : [];
  return {
    albums: items.map(normalizeSpotifyAlbum),
    limit: json?.data?.limit ?? limit,
    offset: json?.data?.offset ?? offset,
  };
}

// --- Electron IPC Helpers (safely fall back in regular browser) ---

export const isElectron = () => Boolean(window.electronAPI);

export async function logToElectron(action, details = {}) {
  if (window.electronAPI?.logAction) {
    try {
      await window.electronAPI.logAction({ action, details });
    } catch {
      // Ignore IPC errors in browser fallback
    }
  }
}

export async function readElectronLogs() {
  if (window.electronAPI?.readLogs) {
    return window.electronAPI.readLogs();
  }
  return null;
}

export async function openElectronLogFolder() {
  if (window.electronAPI?.openLogFolder) {
    return window.electronAPI.openLogFolder();
  }
  return false;
}

export async function exportJournalFile(payload) {
  if (window.electronAPI?.exportJournal) {
    return window.electronAPI.exportJournal(payload);
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'music-journal-export.json';
  a.click();
  URL.revokeObjectURL(url);
  return { saved: true, path: 'Browser Downloads' };
}
