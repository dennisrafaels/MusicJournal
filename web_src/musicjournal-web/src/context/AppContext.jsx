import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  checkApiHealth,
  loginUser,
  registerUser,
  searchAlbums,
  getAlbumDetails,
  getAlbumReviews,
  getUserReviews,
  createAlbumReview,
  updateAlbumReview,
  deleteAlbumReview,
  logToElectron,
} from '../api/client';

const AppContext = createContext(null);

const FEATURED_QUERY = `year:${new Date().getFullYear()}`;
const NEW_RELEASES_QUERY = 'tag:new';
const PAGE_LIMIT = 10;
const MAX_OFFSET = 1000 - PAGE_LIMIT;

function mergeUniqueAlbums(existing, incoming) {
  const seen = new Set(existing.map((a) => a.id));
  const next = [...existing];
  for (const album of incoming) {
    if (album?.id && !seen.has(album.id)) {
      seen.add(album.id);
      next.push(album);
    }
  }
  return next;
}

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
  const numericId = Number(payload.userId ?? payload.id);
  const userId = Number.isSafeInteger(numericId) && numericId > 0 ? numericId : null;
  const username = payload.username || fallbackUsername;
  const displayName = payload.displayName || payload.display_name || username;
  return {
    id: userId !== null ? String(userId) : '',
    userId,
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
    const numericId = Number(saved.userId ?? saved.id);
    if (!Number.isSafeInteger(numericId) || numericId < 1) {
      localStorage.removeItem('mj_user');
      return null;
    }
    return {
      ...saved,
      id: String(numericId),
      userId: numericId,
    };
  });

  const [apiStatus, setApiStatus] = useState('checking'); // 'checking' | 'online' | 'offline'

  const [albumCache, setAlbumCache] = useState(() => {
    const saved = safeParseJson('mj_album_cache', {});
    return saved && typeof saved === 'object' ? saved : {};
  });

  const [featuredAlbums, setFeaturedAlbums] = useState([]);
  const [featuredOffset, setFeaturedOffset] = useState(0);
  const [featuredHasMore, setFeaturedHasMore] = useState(true);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredLoadingMore, setFeaturedLoadingMore] = useState(false);
  const [featuredError, setFeaturedError] = useState('');
  const featuredLoadingMoreRef = useRef(false);

  const [newReleaseAlbums, setNewReleaseAlbums] = useState([]);
  const [newReleasesLoading, setNewReleasesLoading] = useState(true);
  const [newReleasesError, setNewReleasesError] = useState('');

  // Server-synced reviews
  const [userReviews, setUserReviews] = useState([]);
  const [userReviewsLoading, setUserReviewsLoading] = useState(false);
  const [userReviewsError, setUserReviewsError] = useState('');
  const [albumReviewsMap, setAlbumReviewsMap] = useState({});

  // Favorites stay local until backend favorites API exists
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
          const existing = next[album.id];
          next[album.id] =
            existing?.tracks && !album.tracks
              ? { ...existing, ...album, tracks: existing.tracks }
              : { ...existing, ...album };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const refreshFeaturedAlbums = useCallback(async () => {
    setFeaturedLoading(true);
    setFeaturedError('');
    setFeaturedOffset(0);
    setFeaturedHasMore(true);
    try {
      const result = await searchAlbums({
        q: FEATURED_QUERY,
        type: 'all',
        limit: PAGE_LIMIT,
        offset: 0,
      });
      setFeaturedAlbums(result.albums);
      setFeaturedOffset(0);
      setFeaturedHasMore(result.albums.length === PAGE_LIMIT);
      cacheAlbums(result.albums);
    } catch (err) {
      setFeaturedError(err?.message || 'Unable to load albums from Spotify API.');
      setFeaturedHasMore(false);
    } finally {
      setFeaturedLoading(false);
    }
  }, [cacheAlbums]);

  const loadMoreFeaturedAlbums = useCallback(async () => {
    if (featuredLoading || featuredLoadingMoreRef.current || !featuredHasMore) return;
    const nextOffset = featuredOffset + PAGE_LIMIT;
    if (nextOffset > MAX_OFFSET) {
      setFeaturedHasMore(false);
      return;
    }

    featuredLoadingMoreRef.current = true;
    setFeaturedLoadingMore(true);
    setFeaturedError('');
    try {
      const result = await searchAlbums({
        q: FEATURED_QUERY,
        type: 'all',
        limit: PAGE_LIMIT,
        offset: nextOffset,
      });
      setFeaturedAlbums((prev) => mergeUniqueAlbums(prev, result.albums));
      setFeaturedOffset(nextOffset);
      setFeaturedHasMore(result.albums.length === PAGE_LIMIT && nextOffset + PAGE_LIMIT <= MAX_OFFSET);
      cacheAlbums(result.albums);
    } catch (err) {
      setFeaturedError(err?.message || 'Unable to load more albums from Spotify API.');
    } finally {
      featuredLoadingMoreRef.current = false;
      setFeaturedLoadingMore(false);
    }
  }, [featuredLoading, featuredHasMore, featuredOffset, cacheAlbums]);

  const refreshNewReleases = useCallback(async () => {
    setNewReleasesLoading(true);
    setNewReleasesError('');
    try {
      const result = await searchAlbums({
        q: NEW_RELEASES_QUERY,
        type: 'all',
        limit: PAGE_LIMIT,
        offset: 0,
      });
      setNewReleaseAlbums(result.albums);
      cacheAlbums(result.albums);
    } catch (err) {
      setNewReleasesError(err?.message || 'Unable to load new releases from Spotify API.');
    } finally {
      setNewReleasesLoading(false);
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

  const loadAlbumDetails = useCallback(
    async (albumId, { signal } = {}) => {
      const album = await getAlbumDetails(albumId, { signal });
      if (album?.id) cacheAlbums([album]);
      return album;
    },
    [cacheAlbums]
  );

  const loadAlbumReviews = useCallback(async (albumId, { signal } = {}) => {
    const data = await getAlbumReviews(albumId, { signal });
    setAlbumReviewsMap((prev) => ({
      ...prev,
      [albumId]: data,
    }));
    return data;
  }, []);

  const refreshUserReviews = useCallback(
    async (targetUserId = user?.userId) => {
      if (!targetUserId) {
        setUserReviews([]);
        setUserReviewsError('');
        return [];
      }
      setUserReviewsLoading(true);
      setUserReviewsError('');
      try {
        const res = await getUserReviews(targetUserId);
        setUserReviews(res.reviews);
        return res.reviews;
      } catch (err) {
        setUserReviewsError(err?.message || 'Unable to load your reviews.');
        return [];
      } finally {
        setUserReviewsLoading(false);
      }
    },
    [user?.userId]
  );

  const getAlbumById = useCallback(
    (albumId) => albumCache[albumId] || featuredAlbums.find((a) => a.id === albumId) || null,
    [albumCache, featuredAlbums]
  );

  const getAlbumAverageRating = useCallback(
    (albumId) => albumReviewsMap[albumId]?.averageRating ?? null,
    [albumReviewsMap]
  );

  useEffect(() => {
    localStorage.removeItem('mj_reviews');
  }, []);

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
    refreshNewReleases();
  }, [refreshFeaturedAlbums, refreshNewReleases]);

  useEffect(() => {
    if (user?.userId) {
      refreshUserReviews(user.userId);
    } else {
      setUserReviews([]);
      setUserReviewsError('');
    }
  }, [user?.userId, refreshUserReviews]);

  useEffect(() => {
    if (user) localStorage.setItem('mj_user', JSON.stringify(user));
    else localStorage.removeItem('mj_user');
  }, [user]);

  useEffect(() => {
    localStorage.setItem('mj_album_cache', JSON.stringify(albumCache));
  }, [albumCache]);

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
    recordAction('LOGIN', { userId: loggedIn.userId, username: loggedIn.username });
    return loggedIn;
  }

  async function register(username, displayName, password) {
    const res = await registerUser({ username, displayName, password });
    const token = res?.token || res?.data?.token;
    if (token) localStorage.setItem('mj_token', token);
    const created = normalizeUser(res, username);
    setUser(created);
    recordAction('REGISTER', {
      userId: created.userId,
      username: created.username,
      displayName: created.displayName,
    });
    return created;
  }

  function logout() {
    recordAction('LOGOUT', { username: user?.username });
    localStorage.removeItem('mj_token');
    setUser(null);
    setUserReviews([]);
  }

  async function submitReview({ albumId, rating, review }) {
    if (!user?.userId) throw new Error('Please log in to write a review.');
    const created = await createAlbumReview({
      albumId,
      userId: user.userId,
      rating,
      review,
    });
    recordAction('CREATE_REVIEW', { albumId, reviewId: created.reviewId, rating });
    await Promise.all([loadAlbumReviews(albumId), refreshUserReviews(user.userId)]);
    return created;
  }

  async function editReview({ reviewId, albumId, rating, review }) {
    if (!user?.userId) throw new Error('Please log in to update your review.');
    const updated = await updateAlbumReview({
      reviewId,
      userId: user.userId,
      rating,
      review,
    });
    recordAction('UPDATE_REVIEW', { albumId, reviewId, rating });
    await Promise.all([loadAlbumReviews(albumId), refreshUserReviews(user.userId)]);
    return updated;
  }

  async function removeReview({ reviewId, albumId }) {
    if (!user?.userId) throw new Error('Please log in to delete your review.');
    await deleteAlbumReview({ reviewId, userId: user.userId });
    recordAction('DELETE_REVIEW', { albumId, reviewId });
    const tasks = [refreshUserReviews(user.userId)];
    if (albumId) tasks.push(loadAlbumReviews(albumId));
    await Promise.all(tasks);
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
        featuredLoadingMore,
        featuredHasMore,
        featuredError,
        refreshFeaturedAlbums,
        loadMoreFeaturedAlbums,
        newReleaseAlbums,
        newReleasesLoading,
        newReleasesError,
        refreshNewReleases,
        searchCatalogAlbums,
        loadAlbumDetails,
        loadAlbumReviews,
        albumReviewsMap,
        userReviews,
        userReviewsLoading,
        userReviewsError,
        refreshUserReviews,
        getAlbumById,
        getAlbumAverageRating,
        favoriteAlbumIds,
        browserLogs,
        login,
        register,
        logout,
        submitReview,
        editReview,
        removeReview,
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
