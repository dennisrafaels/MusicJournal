import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Star, Bookmark, Search, Disc3, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';

const PAGE_LIMIT = 10;
const MAX_OFFSET = 1000 - PAGE_LIMIT;
const VALID_TYPES = ['all', 'album', 'artist'];

export default function ExplorePage() {
  const {
    featuredAlbums,
    featuredLoading,
    featuredError,
    refreshFeaturedAlbums,
    searchCatalogAlbums,
    favoriteAlbumIds,
    toggleFavoriteAlbum,
    getAlbumAverageRating,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const rawType = searchParams.get('type');
  const searchType = VALID_TYPES.includes(rawType) ? rawType : 'all';
  const urlQuery = searchParams.get('q') || '';

  const [queryInput, setQueryInput] = useState(urlQuery);
  const [offset, setOffset] = useState(0);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Keep input synced when URL changes externally (e.g. from HomePage search bar)
  useEffect(() => {
    setQueryInput(urlQuery);
    setOffset(0);
  }, [urlQuery, searchType]);

  const runSearch = useCallback(
    async ({ q, type, nextOffset, signal }) => {
      const trimmed = q.trim();
      if (!trimmed) {
        setResults([]);
        setError('');
        setLoading(false);
        setHasSearched(false);
        return;
      }

      setLoading(true);
      setError('');
      setHasSearched(true);
      try {
        const res = await searchCatalogAlbums({
          q: trimmed,
          type,
          limit: PAGE_LIMIT,
          offset: nextOffset,
          signal,
        });
        if (!signal?.aborted) {
          setResults(res.albums);
        }
      } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted) return;
        const msg =
          err?.status === 429
            ? `Spotify rate limit reached.${err.retryAfter ? ` Try again in ${err.retryAfter}s.` : ' Please wait a moment and retry.'}`
            : err?.message || 'Unable to search Spotify albums right now.';
        setError(msg);
        setResults([]);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [searchCatalogAlbums]
  );

  // Debounced live search when typing or changing tab/offset
  useEffect(() => {
    const trimmed = queryInput.trim();
    if (!trimmed) {
      setResults([]);
      setError('');
      setLoading(false);
      setHasSearched(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      runSearch({ q: trimmed, type: searchType, nextOffset: offset, signal: controller.signal });
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [queryInput, searchType, offset, runSearch]);

  function setSearchType(nextType) {
    const next = { type: nextType };
    if (queryInput.trim()) next.q = queryInput.trim();
    setOffset(0);
    setSearchParams(next);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = queryInput.trim();
    const next = { type: searchType };
    if (trimmed) next.q = trimmed;
    setOffset(0);
    setSearchParams(next);
    if (trimmed) {
      runSearch({ q: trimmed, type: searchType, nextOffset: 0 });
    }
  }

  const isSearching = queryInput.trim().length > 0;
  const displayedAlbums = isSearching ? results : featuredAlbums;
  const activeLoading = isSearching ? loading : featuredLoading;
  const activeError = isSearching ? error : featuredError;
  const canGoPrev = isSearching && offset > 0;
  const canGoNext = isSearching && results.length === PAGE_LIMIT && offset + PAGE_LIMIT <= MAX_OFFSET;

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title" style={{ fontSize: '1.65rem' }}>
            Explore Spotify Albums
          </h1>
          <p className="muted">
            Search the live Spotify catalog via MusicJournal API to rate, favorite, or review albums.
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Search mode">
        <button
          type="button"
          className={`tab ${searchType === 'all' ? 'active' : ''}`}
          onClick={() => setSearchType('all')}
        >
          All
        </button>
        <button
          type="button"
          className={`tab ${searchType === 'album' ? 'active' : ''}`}
          onClick={() => setSearchType('album')}
        >
          Album Name
        </button>
        <button
          type="button"
          className={`tab ${searchType === 'artist' ? 'active' : ''}`}
          onClick={() => setSearchType('artist')}
        >
          Artist
        </button>
      </div>

      <form className="toolbar" onSubmit={handleSubmit}>
        <input
          className="input search-input"
          placeholder={
            searchType === 'album'
              ? 'Search by album name (e.g. Blonde, Discovery)...'
              : searchType === 'artist'
                ? 'Search albums by artist (e.g. Daft Punk, Dijon)...'
                : 'Search any album or artist on Spotify...'
          }
          value={queryInput}
          onChange={(e) => {
            setQueryInput(e.target.value);
            setOffset(0);
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Search size={16} />
          Search
        </button>
      </form>

      {activeError && (
        <div className="alert alert-error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span>{activeError}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              isSearching
                ? runSearch({ q: queryInput, type: searchType, nextOffset: offset })
                : refreshFeaturedAlbums()
            }
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {!activeError && activeLoading && (
        <p className="muted" style={{ padding: '1rem 0' }}>
          {isSearching ? 'Searching Spotify...' : 'Loading featured albums from Spotify...'}
        </p>
      )}

      {!activeLoading && !activeError && displayedAlbums.length === 0 && (
        <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <p className="muted">
            {isSearching && hasSearched
              ? `No albums found for "${queryInput.trim()}". Try a different keyword or switch search mode.`
              : 'No albums available right now.'}
          </p>
        </div>
      )}

      {!activeLoading && displayedAlbums.length > 0 && (
        <>
          {!isSearching && (
            <p className="muted" style={{ fontSize: '0.85rem', marginBottom: '0.85rem' }}>
              Showing live featured albums from Spotify. Start typing above to search any release.
            </p>
          )}
          <div className="grid-cards">
            {displayedAlbums.map((album, idx) => {
              const fav = favoriteAlbumIds.includes(album.id);
              const avgRating = getAlbumAverageRating(album.id);
              const year = album.releaseDate ? album.releaseDate.slice(0, 4) : '';
              return (
                <div key={album.id} className="card card-interactive">
                  <span className="rank-badge">#{offset + idx + 1}</span>
                  <Link to={`/detail/album/${album.id}`} state={{ album }}>
                    {album.coverUrl ? (
                      <img src={album.coverUrl} alt={album.title} className="cover" />
                    ) : (
                      <div
                        className="cover"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(130, 116, 236, 0.12)',
                        }}
                      >
                        <Disc3 size={40} color="#8274ec" />
                      </div>
                    )}
                    <div className="card-title">{album.title}</div>
                    <div className="card-subtitle">
                      {album.artistName}
                      {year ? ` • ${year}` : ''}
                    </div>
                  </Link>
                  <div className="card-meta">
                    {avgRating !== null ? (
                      <span className="rating-pill">
                        <Star size={13} fill="#f59e0b" color="#f59e0b" />
                        {avgRating.toFixed(1)}
                      </span>
                    ) : (
                      <span className="muted" style={{ fontSize: '0.76rem', textTransform: 'capitalize' }}>
                        {album.albumType}
                        {album.totalTracks ? ` • ${album.totalTracks} tracks` : ''}
                      </span>
                    )}
                    <button
                      type="button"
                      className={`btn btn-sm ${fav ? 'btn-purple' : ''}`}
                      onClick={() => toggleFavoriteAlbum(album.id, album)}
                      title={fav ? 'Remove from Favorite Albums' : 'Add to Favorite Albums'}
                    >
                      <Bookmark size={13} fill={fav ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {isSearching && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                Showing {offset + 1}–{offset + results.length}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!canGoPrev}
                  onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_LIMIT))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={!canGoNext}
                  onClick={() => setOffset((prev) => Math.min(MAX_OFFSET, prev + PAGE_LIMIT))}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
