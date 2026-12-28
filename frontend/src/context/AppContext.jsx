import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  checkApiHealth,
  loginUser,
  registerUser,
  searchAlbums,
  logToElectron,
} from '../api/client';

const AppContext = createContext(null);

const MOCK_ID_RE = /^(al_|t_)\d+$/;
const FEATURED_QUERY = '2024';

function safeParseJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeUser(raw, fallbackUsername = 'user') {
  const payload = raw?.user || raw?.data?.user || raw?.data || raw || {};
  const id = String(payload.userId ?? payload.id ?? `u_${Date.now()}`);
  const username = payload.username || fallbackUsername;
  const displayName = payload.displayName || payload.display_name || username;
  return {
    id,
    username,
    displayName,
    bio: payload.bio || 'Music Journal listener',
    avatarUrl: payload.avatarUrl || '',
  };
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = safeParseJson('mj_user', null);
    if (!saved || saved.isDemo) {
      localStorage.removeItem('mj_user');
      return null;
    }
    return saved;
  });

  const [apiStatus, setApiStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  const [albumCache, setAlbumCache] = useState(() => {
    const saved = safeParseJson('mj_album_cache', {});
    return saved && typeof saved === 'object' ? saved : {};
  });

  const [featuredAlbums, setFeaturedAlbums] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState('');

  const [reviews, setReviews] = useState(() => {
    const saved = safeParseJson('mj_reviews', []);
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (r) =>
        r &&
        r.userId !== 'u_01' &&
        r.username !== 'demo_user' &&
        !MOCK_ID_RE.test(String(r.targetId || ''))
    );
  });

  const [favoriteAlbumIds, setFavoriteAlbumIds] = useState(() => {
    const saved = safeParseJson('mj_fav_albums', []);
    if (!Array.isArray(saved)) return [];
    return saved.filter((id) => typeof id === 'string' && !/^al_\d+$/.test(id));
  });

  const [browserLogs, setBrowserLogs] = useState(() => {
    const saved = safeParseJson('mj_logs', []);
    return Array.isArray(saved) ? saved : [];
  });

  const recordAction = useCallback((action, details = {}) => {
    const line = `[${new Date().toISOString()}] ${action} ${JSON.stringify(details)}`;
    setBrowserLogs((prev) => [...prev.slice(-49), line]);
    logToElectron(action, details);
  }, []);

  const cacheAlbums = useCallback((list) => {
    if (!Array.isArray(list) || list.length === 0) return;
    setAlbumCache((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const album of list) {
        if (album?.id) {
          next[album.id] = album;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const refreshFeaturedAlbums = useCallback(async () => {
    setFeaturedLoading(true);
    setFeaturedError('');
    try {
      const result = await searchAlbums({ q: FEATURED_QUERY, type: 'all', limit: 10, offset: 0 });
      setFeaturedAlbums(result.albums);
      cacheAlbums(result.albums);
    } catch (err) {
      setFeaturedError(err?.message || 'Unable to load albums from Spotify API.');
    } finally {
      setFeaturedLoading(false);
    }
  }, [cacheAlbums]);

  const searchCatalogAlbums = useCallback(
    async ({ q, type = 'all', limit = 10, offset = 0, signal } = {}) => {
      const result = await searchAlbums({ q, type, limit, offset, signal });
      cacheAlbums(result.albums);
      recordAction('SEARCH_ALBUMS', {
        q: typeof q === 'string' ? q.trim() : '',
        type,
        offset,
        count: result.albums.length,
      });
      return result;
    },
    [cacheAlbums, recordAction]
  );

  const getAlbumById = useCallback(
    (albumId) =>
      albumCache[albumId] || featuredAlbums.find((a) => a.id === albumId) || null,
    [albumCache, featuredAlbums]
  );

  const getAlbumAverageRating = useCallback(
    (albumId) => {
      const matching = reviews.filter(
        (r) => r.targetType === 'album' && r.targetId === albumId && Number.isFinite(Number(r.rating))
      );
      if (matching.length === 0) return null;
      const total = matching.reduce((sum, r) => sum + Number(r.rating), 0);
      return total / matching.length;
    },
    [reviews]
  );

  useEffect(() => {
    let active = true;
    checkApiHealth()
      .then((res) => {
        if (active) setApiStatus(res?.status === 'ok' ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    refreshFeaturedAlbums();
  }, [refreshFeaturedAlbums]);

  useEffect(() => {
    if (user) localStorage.setItem('mj_user', JSON.stringify(user));
    else localStorage.removeItem('mj_user');
  }, [user]);

  useEffect(() => {
    localStorage.setItem('mj_album_cache', JSON.stringify(albumCache));
  }, [albumCache]);

  useEffect(() => {
    localStorage.setItem('mj_reviews', JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('mj_fav_albums', JSON.stringify(favoriteAlbumIds));
  }, [favoriteAlbumIds]);

  useEffect(() => {
    localStorage.setItem('mj_logs', JSON.stringify(browserLogs.slice(-50)));
  }, [browserLogs]);

  async function login(username, password) {
    const res = await loginUser({ username, password });
    const token = res?.token || res?.data?.token;
    if (token) localStorage.setItem('mj_token', token);
    const loggedIn = normalizeUser(res, username);
    setUser(loggedIn);
    recordAction('LOGIN', { username: loggedIn.username, source: 'railway-api' });
    return loggedIn;
  }

  async function register(username, displayName, password) {
    const res = await registerUser({ username, displayName, password });
    const token = res?.token || res?.data?.token;
    if (token) localStorage.setItem('mj_token', token);
    const created = normalizeUser(res, username);
    setUser(created);
    recordAction('REGISTER', {
      userId: created.id,
      username: created.username,
      displayName: created.displayName,
      source: 'railway-api',
    });
    return created;
  }

  function logout() {
    recordAction('LOGOUT', { username: user?.username });
    localStorage.removeItem('mj_token');
    setUser(null);
  }

  // Persisted locally until backend journal/review endpoints exist
  async function addReview({ targetType = 'album', targetId, targetTitle, rating, content }) {
    if (!user) throw new Error('Please log in to write a review.');
    const newReview = {
      id: `r_${Date.now()}`,
      userId: user.id,
      username: user.username,
      targetType,
      targetId,
      targetTitle,
      rating,
      content,
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [newReview, ...prev]);
    recordAction('CREATE_REVIEW', { targetType, targetId, rating });
    return newReview;
  }

  async function deleteReview(reviewId) {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    recordAction('DELETE_REVIEW', { reviewId });
  }

  async function toggleFavoriteAlbum(albumId, albumObj = null) {
    if (albumObj) cacheAlbums([albumObj]);
    const exists = favoriteAlbumIds.includes(albumId);
    setFavoriteAlbumIds((prev) =>
      exists ? prev.filter((id) => id !== albumId) : [...prev, albumId]
    );
    recordAction(exists ? 'UNFAVORITE_ALBUM' : 'FAVORITE_ALBUM', { albumId });
  }

  async function updateProfile(updates) {
    const updated = { ...user, ...updates };
    setUser(updated);
    recordAction('UPDATE_PROFILE', { username: updated.username });
    return updated;
  }

  return (
    <AppContext.Provider
      value={{
        user,
        apiStatus,
        albumCache,
        cacheAlbums,
        featuredAlbums,
        featuredLoading,
        featuredError,
        refreshFeaturedAlbums,
        searchCatalogAlbums,
        getAlbumById,
        getAlbumAverageRating,
        reviews,
        favoriteAlbumIds,
        browserLogs,
        login,
        register,
        logout,
        addReview,
        deleteReview,
        toggleFavoriteAlbum,
        updateProfile,
        recordAction,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
