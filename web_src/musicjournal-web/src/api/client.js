// Connects to the local MusicJournal backend (127.0.0.1:3000) via `/api`.
// In Vite dev mode, `/api` is proxied in vite.config.js (override with VITE_PROXY_TARGET if needed).
export const LOCAL_API_ORIGIN = 'http://127.0.0.1:3000';
export const REMOTE_API_ORIGIN = 'https://musicjournal-production.up.railway.app';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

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
    const err = new Error(msg);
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

export function normalizeSpotifyTrack(raw) {
  const artists = Array.isArray(raw?.artists)
    ? raw.artists.filter(Boolean).map((artist) => ({
        artistId: artist.artistId || '',
        name: artist.name || '',
      }))
    : [];

  return {
    trackId: raw.trackId || '',
    name: raw.name || 'Untitled Track',
    artists,
    artistName: artists.map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Artist',
    trackNumber: typeof raw.trackNumber === 'number' ? raw.trackNumber : null,
    discNumber: typeof raw.discNumber === 'number' ? raw.discNumber : 1,
    durationMs: typeof raw.durationMs === 'number' ? raw.durationMs : null,
    spotifyUrl: raw.spotifyUrl || '',
  };
}

export function normalizeSpotifyAlbum(raw) {
  const artists = Array.isArray(raw?.artists)
    ? raw.artists.filter(Boolean).map((artist) => ({
        artistId: artist.artistId || '',
        name: artist.name || '',
      }))
    : [];

  const tracks = Array.isArray(raw?.tracks) ? raw.tracks.map(normalizeSpotifyTrack) : undefined;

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
    ...(tracks !== undefined ? { tracks } : {}),
  };
}

export function normalizeReview(raw) {
  return {
    id: String(raw.reviewId),
    reviewId: Number(raw.reviewId),
    userId: Number(raw.userId),
    displayName: raw.displayName || '',
    albumId: raw.albumId || '',
    rating: Number(raw.rating),
    review: raw.review || '',
    createdAt: raw.createdAt || '',
    updatedAt: raw.updatedAt || '',
  };
}

export function formatDuration(durationMs) {
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs < 0) {
    return '';
  }
  const totalSeconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// --- Live Backend Endpoints (MusicJournal API) ---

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

export async function getAlbumDetails(albumId, { signal } = {}) {
  const res = await fetch(`${API_BASE_URL}/albums/${encodeURIComponent(albumId)}`, { signal });
  const json = await parseResponse(res);
  return normalizeSpotifyAlbum(json?.data || {});
}

export async function getAlbumReviews(albumId, { signal } = {}) {
  const res = await fetch(`${API_BASE_URL}/albums/${encodeURIComponent(albumId)}/reviews`, {
    signal,
  });
  const json = await parseResponse(res);
  const data = json?.data || {};
  return {
    reviews: Array.isArray(data.reviews) ? data.reviews.map(normalizeReview) : [],
    averageRating:
      typeof data.averageRating === 'number' && Number.isFinite(data.averageRating)
        ? data.averageRating
        : null,
    reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
  };
}

export async function getUserReviews(userId, { signal } = {}) {
  const res = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(userId)}/reviews`, {
    signal,
  });
  const json = await parseResponse(res);
  const data = json?.data || {};
  return {
    reviews: Array.isArray(data.reviews) ? data.reviews.map(normalizeReview) : [],
    reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
  };
}

export async function createAlbumReview({ albumId, userId, rating, review }) {
  const res = await fetch(`${API_BASE_URL}/albums/${encodeURIComponent(albumId)}/reviews`, {
    method: 'POST',
    headers: getAuthHeaders('application/json'),
    body: JSON.stringify({
      userId: Number(userId),
      rating: Number(rating),
      review: String(review).trim(),
    }),
  });
  const json = await parseResponse(res);
  return normalizeReview(json?.data || {});
}

export async function updateAlbumReview({ reviewId, userId, rating, review }) {
  const res = await fetch(`${API_BASE_URL}/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PUT',
    headers: getAuthHeaders('application/json'),
    body: JSON.stringify({
      userId: Number(userId),
      rating: Number(rating),
      review: String(review).trim(),
    }),
  });
  const json = await parseResponse(res);
  return normalizeReview(json?.data || {});
}

export async function deleteAlbumReview({ reviewId, userId }) {
  const params = new URLSearchParams({ userId: String(Number(userId)) });
  const res = await fetch(
    `${API_BASE_URL}/reviews/${encodeURIComponent(reviewId)}?${params.toString()}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(null),
    }
  );
  return parseResponse(res);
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
