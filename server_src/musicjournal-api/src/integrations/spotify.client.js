require('../config/env');

const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const API_BASE_URL = 'https://api.spotify.com/v1/';

let cachedToken;
let pendingToken;

async function fetchJson(operation, url, options) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    const reason = error.name === 'TimeoutError' ? 'timed out' : 'failed to connect';
    throw new Error(`${operation} ${reason}.`);
  }

  if (!response.ok) {
    const error = new Error(`${operation} failed (HTTP ${response.status}).`);
    error.status = response.status;
    if (url === TOKEN_URL && response.status === 400) {
      error.code = 'SPOTIFY_AUTH_ERROR';
    }
    if (response.status === 429) {
      error.retryAfter = response.headers.get('retry-after');
    }
    await response.body?.cancel();
    throw error;
  }

  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    throw new Error(`${operation} returned invalid JSON.`);
  }
}

async function requestToken() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    const error = new Error('Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to use Spotify.');
    error.code = 'SPOTIFY_AUTH_ERROR';
    throw error;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const requestedAt = Date.now();
  const data = await fetchJson('Spotify token request', TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
  });

  if (
    typeof data?.access_token !== 'string' || !data.access_token.trim() ||
    !Number.isFinite(data.expires_in) || data.expires_in <= 0
  ) {
    throw new Error('Invalid Spotify token response.');
  }

  const lifetimeMs = data.expires_in * 1000;
  const marginMs = Math.min(30000, lifetimeMs * 0.1);
  cachedToken = {
    value: data.access_token,
    expiresAt: requestedAt + lifetimeMs - marginMs,
  };
  return cachedToken;
}

async function getAccessToken() {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken;
  }

  // Concurrent callers share one token exchange, including after a 401.
  if (!pendingToken) {
    pendingToken = requestToken().finally(() => {
      pendingToken = undefined;
    });
  }
  return pendingToken;
}

async function spotifyRequest(path, query = {}) {
  const url = new URL(path.replace(/^\/+/, ''), API_BASE_URL);
  if (!url.href.startsWith(API_BASE_URL)) {
    throw new Error('Expected a Spotify Web API path.');
  }
  for (const [name, value] of Object.entries(query)) {
    url.searchParams.set(name, value);
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAccessToken();
    try {
      return await fetchJson('Spotify API request', url, {
        headers: { Authorization: `Bearer ${token.value}` },
      });
    } catch (error) {
      if (error.status !== 401) throw error;
      // A late 401 must not discard a newer token obtained by another request.
      if (cachedToken === token) cachedToken = undefined;
      if (attempt === 1) throw error;
    }
  }
}

module.exports = { spotifyRequest };
