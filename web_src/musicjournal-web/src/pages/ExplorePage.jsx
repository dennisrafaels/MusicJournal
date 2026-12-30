import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Star,
  Bookmark,
  Search,
  Disc3,
  RefreshCw,
  SlidersHorizontal,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const PAGE_LIMIT = 10;
const MAX_OFFSET = 1000 - PAGE_LIMIT;
const ARTISTS_PER_BATCH = 3;
const ALBUMS_PER_ARTIST = 4;
const VALID_TYPES = ['all', 'album', 'artist'];

// Spotify's /search?type=album endpoint treats plain genre words (e.g. "pop") as title keywords.
// Map each genre to iconic artists of that genre so users get authentic albums on Spotify.
const GENRE_ARTISTS = {
  Pop: [
    'Taylor Swift',
    'Sabrina Carpenter',
    'Billie Eilish',
    'Dua Lipa',
    'Olivia Rodrigo',
    'Ariana Grande',
    'The Weeknd',
    'Charli XCX',
    'Bruno Mars',
    'Chappell Roan',
    'Harry Styles',
    'Gracie Abrams',
  ],
  'Hip-Hop': [
    'Kendrick Lamar',
    'Travis Scott',
    'Tyler, The Creator',
    'Drake',
    'J. Cole',
    'Future',
    'Kanye West',
    'Metro Boomin',
    '21 Savage',
    'A$AP Rocky',
    'Playboi Carti',
    'Denzel Curry',
  ],
  'R&B': [
    'Frank Ocean',
    'SZA',
    'Daniel Caesar',
    'Brent Faiyaz',
    'Summer Walker',
    'H.E.R.',
    'Steve Lacy',
    'Snoh Aalegra',
    'Giveon',
    'Kali Uchis',
    'Leon Thomas',
    'Jhené Aiko',
  ],
  Rock: [
    'Radiohead',
    'Linkin Park',
    'Foo Fighters',
    'Green Day',
    'Fleetwood Mac',
    'Queen',
    'Red Hot Chili Peppers',
    'Oasis',
    'Muse',
    'My Chemical Romance',
    'Paramore',
    'The Killers',
  ],
  Alternative: [
    'Arctic Monkeys',
    'Tame Impala',
    'The Strokes',
    'Gorillaz',
    'Lana Del Rey',
    'The 1975',
    'Twenty One Pilots',
    'Cigarettes After Sex',
    'Deftones',
    'Cage The Elephant',
    'Wallows',
    'The Neighbourhood',
  ],
  Indie: [
    'Clairo',
    'Beabadoobee',
    'Mac DeMarco',
    'Phoebe Bridgers',
    'Mitski',
    'Men I Trust',
    'Faye Webster',
    'Boygenius',
    'Dominic Fike',
    'Rex Orange County',
    'TV Girl',
    'Still Woozy',
  ],
  Electronic: [
    'Daft Punk',
    'Fred again..',
    'Disclosure',
    'KAYTRANADA',
    'Calvin Harris',
    'Flume',
    'Skrillex',
    'RÜFÜS DU SOL',
    'Jamie xx',
    'ODESZA',
    'Porter Robinson',
    'Justice',
  ],
  Jazz: [
    'Laufey',
    'Robert Glasper',
    'Kamasi Washington',
    'Bill Evans',
    'Miles Davis',
    'John Coltrane',
    'Chet Baker',
    'Norah Jones',
    'Yussef Dayes',
    'Herbie Hancock',
    'Dominique Fils-Aimé',
    'BadBadNotGood',
  ],
  'K-Pop': [
    'BTS',
    'NewJeans',
    'BLACKPINK',
    'aespa',
    'LE SSERAFIM',
    'SEVENTEEN',
    'Stray Kids',
    'IVE',
    'TAEYEON',
    'IU',
    'EXO',
    'TWICE',
  ],
  'J-Pop': [
    'YOASOBI',
    'Fujii Kaze',
    'Kenshi Yonezu',
    'Ado',
    'Vaundy',
    'Mrs. GREEN APPLE',
    'King Gnu',
    'Hikaru Utada',
    'Aimer',
    'Official HIGE DANdism',
    'Creepy Nuts',
    'LiSA',
  ],
  Country: [
    'Zach Bryan',
    'Morgan Wallen',
    'Kacey Musgraves',
    'Chris Stapleton',
    'Noah Kahan',
    'Luke Combs',
    'Shaboozey',
    'Jelly Roll',
    'Sturgill Simpson',
    'Beyoncé',
    'Dolly Parton',
    'Johnny Cash',
  ],
  Latin: [
    'Bad Bunny',
    'Karol G',
    'Peso Pluma',
    'Feid',
    'Rauw Alejandro',
    'ROSALÍA',
    'J Balvin',
    'Shakira',
    'Daddy Yankee',
    'Kali Uchis',
    'Natanael Cano',
    'Fuerza Regida',
  ],
  Classical: [
    'Ludovico Einaudi',
    'Max Richter',
    'Yo-Yo Ma',
    'Lang Lang',
    'Ólafur Arnalds',
    'Nils Frahm',
    'Yiruma',
    'Joe Hisaishi',
    'Ryuichi Sakamoto',
    'Frédéric Chopin',
    'Claude Debussy',
    'Philip Glass',
  ],
  Soul: [
    'Silk Sonic',
    'Anderson .Paak',
    'Leon Bridges',
    'Stevie Wonder',
    'Marvin Gaye',
    'Erykah Badu',
    "D'Angelo",
    'Thundercat',
    'Amy Winehouse',
    'Khruangbin',
    'Black Pumas',
    'Jorja Smith',
  ],
  Metal: [
    'Metallica',
    'System Of A Down',
    'Bring Me The Horizon',
    'Sleep Token',
    'Slipknot',
    'Tool',
    'Avenged Sevenfold',
    'Iron Maiden',
    'Black Sabbath',
    'Spiritbox',
    'Gojira',
    'Megadeth',
  ],
  Soundtrack: [
    'Hans Zimmer',
    'Ludwig Göransson',
    'John Williams',
    'RADWIMPS',
    'Joe Hisaishi',
    'Trent Reznor',
    'Ramin Djawadi',
    'Howard Shore',
    'Ennio Morricone',
    'Justin Hurwitz',
    'Thomas Newman',
    'Alexandre Desplat',
  ],
};

const GENRES = ['All', ...Object.keys(GENRE_ARTISTS)];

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

function interleaveUniqueAlbums(lists) {
  const seen = new Set();
  const out = [];
  const maxLen = lists.reduce((max, arr) => Math.max(max, arr.length), 0);
  for (let i = 0; i < maxLen; i += 1) {
    for (const list of lists) {
      const album = list[i];
      if (album?.id && !seen.has(album.id)) {
        seen.add(album.id);
        out.push(album);
      }
    }
  }
  return out;
}

export default function ExplorePage() {
  const {
    featuredAlbums,
    featuredLoading,
    featuredLoadingMore,
    featuredHasMore,
    featuredError,
    refreshFeaturedAlbums,
    loadMoreFeaturedAlbums,
    searchCatalogAlbums,
    favoriteAlbumIds,
    toggleFavoriteAlbum,
    getAlbumAverageRating,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const rawType = searchParams.get('type');
  const searchType = VALID_TYPES.includes(rawType) ? rawType : 'all';
  const rawGenre = searchParams.get('genre');
  const genre = GENRES.includes(rawGenre) ? rawGenre : 'All';
  const urlQuery = searchParams.get('q') || '';

  const [queryInput, setQueryInput] = useState(urlQuery);
  const [genreOpen, setGenreOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [genreBatchIndex, setGenreBatchIndex] = useState(0);
  const [results, setResults] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const loadingMoreRef = useRef(false);
  const sentinelRef = useRef(null);
  const genreMenuRef = useRef(null);
  const genreBatchCacheRef = useRef({});

  // Keep input synced when URL changes externally (e.g. from HomePage search bar)
  useEffect(() => {
    setQueryInput(urlQuery);
    setOffset(0);
    setGenreBatchIndex(0);
    setHasMore(true);
  }, [urlQuery, searchType, genre]);

  // Close genre menu on click outside or Escape
  useEffect(() => {
    if (!genreOpen) return;
    const handleClickOutside = (e) => {
      if (genreMenuRef.current && !genreMenuRef.current.contains(e.target)) {
        setGenreOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setGenreOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [genreOpen]);

  const formatSearchError = (err) =>
    err?.status === 429
      ? `Spotify rate limit reached.${err.retryAfter ? ` Try again in ${err.retryAfter}s.` : ' Please wait a moment and retry.'}`
      : err?.message || 'Unable to search Spotify albums right now.';

  const fetchGenreBatch = useCallback(
    async (selectedGenre, batchIdx, signal) => {
      const cacheKey = `${selectedGenre}:${batchIdx}`;
      if (genreBatchCacheRef.current[cacheKey]) {
        return genreBatchCacheRef.current[cacheKey];
      }

      const roster = GENRE_ARTISTS[selectedGenre] || [];
      const start = batchIdx * ARTISTS_PER_BATCH;
      const slice = roster.slice(start, start + ARTISTS_PER_BATCH);
      if (slice.length === 0) return [];

      const settled = await Promise.allSettled(
        slice.map((artistName) =>
          searchCatalogAlbums({
            q: artistName,
            type: 'artist',
            limit: ALBUMS_PER_ARTIST,
            offset: 0,
            signal,
          })
        )
      );

      if (signal?.aborted) {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      const successful = settled
        .filter((item) => item.status === 'fulfilled')
        .map((item) => item.value.albums);

      if (successful.length === 0) {
        const firstErr = settled.find((item) => item.status === 'rejected')?.reason;
        throw firstErr || new Error(`Unable to load ${selectedGenre} albums.`);
      }

      const merged = interleaveUniqueAlbums(successful);
      genreBatchCacheRef.current[cacheKey] = merged;
      return merged;
    },
    [searchCatalogAlbums]
  );

  const runInitialGenreBrowse = useCallback(
    async (selectedGenre, signal) => {
      const roster = GENRE_ARTISTS[selectedGenre] || [];
      setLoading(true);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      setError('');
      setHasSearched(true);
      setGenreBatchIndex(0);
      try {
        const albums = await fetchGenreBatch(selectedGenre, 0, signal);
        if (!signal?.aborted) {
          setResults(albums);
          setGenreBatchIndex(1);
          setHasMore(ARTISTS_PER_BATCH < roster.length);
        }
      } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted) return;
        setError(formatSearchError(err));
        setResults([]);
        setHasMore(false);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [fetchGenreBatch]
  );

  const loadMoreGenre = useCallback(async () => {
    const roster = GENRE_ARTISTS[genre] || [];
    const nextStart = genreBatchIndex * ARTISTS_PER_BATCH;
    if (loading || loadingMoreRef.current || nextStart >= roster.length) {
      if (nextStart >= roster.length) setHasMore(false);
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError('');
    try {
      const more = await fetchGenreBatch(genre, genreBatchIndex);
      setResults((prev) => mergeUniqueAlbums(prev, more));
      const nextIdx = genreBatchIndex + 1;
      setGenreBatchIndex(nextIdx);
      setHasMore(nextIdx * ARTISTS_PER_BATCH < roster.length);
    } catch (err) {
      setError(formatSearchError(err));
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [genre, genreBatchIndex, loading, fetchGenreBatch]);

  const runInitialSearch = useCallback(
    async ({ q, type, signal }) => {
      const trimmed = q.trim();
      if (!trimmed) {
        setResults([]);
        setOffset(0);
        setHasMore(true);
        setError('');
        setLoading(false);
        setHasSearched(false);
        return;
      }

      setLoading(true);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      setError('');
      setHasSearched(true);
      setOffset(0);
      try {
        const res = await searchCatalogAlbums({
          q: trimmed,
          type,
          limit: PAGE_LIMIT,
          offset: 0,
          signal,
        });
        if (!signal?.aborted) {
          setResults(res.albums);
          setOffset(0);
          setHasMore(res.albums.length === PAGE_LIMIT);
        }
      } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted) return;
        setError(formatSearchError(err));
        setResults([]);
        setHasMore(false);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [searchCatalogAlbums]
  );

  const loadMoreSearch = useCallback(async () => {
    const trimmed = queryInput.trim();
    if (!trimmed || loading || loadingMoreRef.current || !hasMore) return;
    const nextOffset = offset + PAGE_LIMIT;
    if (nextOffset > MAX_OFFSET) {
      setHasMore(false);
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError('');
    try {
      const res = await searchCatalogAlbums({
        q: trimmed,
        type: searchType,
        limit: PAGE_LIMIT,
        offset: nextOffset,
      });
      setResults((prev) => mergeUniqueAlbums(prev, res.albums));
      setOffset(nextOffset);
      setHasMore(res.albums.length === PAGE_LIMIT && nextOffset + PAGE_LIMIT <= MAX_OFFSET);
    } catch (err) {
      setError(formatSearchError(err));
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [queryInput, searchType, offset, loading, hasMore, searchCatalogAlbums]);

  const isTextSearching = queryInput.trim().length > 0;
  const isGenreBrowsing = !isTextSearching && genre !== 'All';
  const isFiltering = isTextSearching || isGenreBrowsing;

  // Trigger text search or authentic genre browse
  useEffect(() => {
    if (!isFiltering) {
      setResults([]);
      setOffset(0);
      setGenreBatchIndex(0);
      setHasMore(true);
      setError('');
      setLoading(false);
      setHasSearched(false);
      return;
    }

    const controller = new AbortController();
    if (isGenreBrowsing) {
      runInitialGenreBrowse(genre, controller.signal);
      return () => controller.abort();
    }

    const timer = setTimeout(() => {
      runInitialSearch({
        q: queryInput,
        type: searchType,
        signal: controller.signal,
      });
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isFiltering, isGenreBrowsing, genre, queryInput, searchType, runInitialGenreBrowse, runInitialSearch]);

  const displayedAlbums = isFiltering ? results : featuredAlbums;
  const activeLoading = isFiltering ? loading : featuredLoading;
  const activeLoadingMore = isFiltering ? loadingMore : featuredLoadingMore;
  const activeHasMore = isFiltering ? hasMore : featuredHasMore;
  const activeError = isFiltering ? error : featuredError;

  const handleLoadMore = useCallback(() => {
    if (isGenreBrowsing) {
      loadMoreGenre();
    } else if (isTextSearching) {
      loadMoreSearch();
    } else {
      loadMoreFeaturedAlbums();
    }
  }, [isGenreBrowsing, isTextSearching, loadMoreGenre, loadMoreSearch, loadMoreFeaturedAlbums]);

  // Infinite scroll sentinel
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || activeLoading || activeLoadingMore || !activeHasMore || activeError) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [activeLoading, activeLoadingMore, activeHasMore, activeError, displayedAlbums.length, handleLoadMore]);

  function setSearchType(nextType) {
    const next = { type: nextType };
    if (queryInput.trim()) {
      next.q = queryInput.trim();
    } else if (genre !== 'All') {
      next.genre = genre;
    }
    setOffset(0);
    setHasMore(true);
    setSearchParams(next);
  }

  function selectGenre(nextGenre) {
    setGenreOpen(false);
    setQueryInput('');
    setOffset(0);
    setGenreBatchIndex(0);
    setHasMore(true);
    const next = { type: searchType };
    if (nextGenre && nextGenre !== 'All') next.genre = nextGenre;
    setSearchParams(next);
  }

  function handleQueryInputChange(value) {
    setQueryInput(value);
    setOffset(0);
    setHasMore(true);
    if (value.trim() && genre !== 'All') {
      setSearchParams({ type: searchType, q: value.trim() }, { replace: true });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = queryInput.trim();
    const next = { type: searchType };
    if (trimmed) {
      next.q = trimmed;
      setSearchParams(next);
      runInitialSearch({ q: trimmed, type: searchType });
    } else if (genre !== 'All') {
      next.genre = genre;
      setSearchParams(next);
      runInitialGenreBrowse(genre);
    } else {
      setSearchParams(next);
    }
  }

  return (
    <div>
      <div className="section-header">
        <h1 className="section-title" style={{ fontSize: '1.65rem' }}>
          Explore Spotify Albums
        </h1>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div className="tabs" role="tablist" aria-label="Search mode" style={{ marginBottom: 0 }}>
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

        <div className="genre-dropdown" ref={genreMenuRef}>
          <button
            type="button"
            className={`btn genre-trigger ${genre !== 'All' ? 'btn-purple' : ''}`}
            onClick={() => setGenreOpen((open) => !open)}
            aria-expanded={genreOpen}
            aria-haspopup="listbox"
          >
            <SlidersHorizontal size={16} />
            <span>Genre: {genre}</span>
            <ChevronDown
              size={16}
              style={{
                transform: genreOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.16s ease',
              }}
            />
          </button>

          <AnimatePresence>
            {genreOpen && (
              <motion.div
                className="genre-menu"
                role="listbox"
                aria-label="Choose genre"
                style={{ maxHeight: '300px', overflowY: 'auto' }}
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
              >
                {GENRES.map((g) => {
                  const selected = genre === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`genre-option ${selected ? 'active' : ''}`}
                      onClick={() => selectGenre(g)}
                    >
                      <span>{g}</span>
                      {selected && <Check size={15} />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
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
          onChange={(e) => handleQueryInputChange(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Search size={16} />
          Search
        </button>
      </form>

      {activeError && displayedAlbums.length === 0 && (
        <div className="alert alert-error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span>{activeError}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              isGenreBrowsing
                ? runInitialGenreBrowse(genre)
                : isTextSearching
                  ? runInitialSearch({ q: queryInput, type: searchType })
                  : refreshFeaturedAlbums()
            }
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {!activeError && activeLoading && (
        <p className="muted" style={{ padding: '1rem 0' }}>
          {isGenreBrowsing
            ? `Loading ${genre} albums...`
            : isTextSearching
              ? 'Searching Spotify...'
              : 'Loading featured albums from Spotify...'}
        </p>
      )}

      {!activeLoading && !activeError && displayedAlbums.length === 0 && (
        <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <p className="muted">
            {isFiltering && hasSearched
              ? `No albums found${queryInput.trim() ? ` for "${queryInput.trim()}"` : ''}${isGenreBrowsing ? ` in ${genre}` : ''}. Try a different keyword or genre.`
              : 'No albums available right now.'}
          </p>
        </div>
      )}

      {!activeLoading && displayedAlbums.length > 0 && (
        <>
          <div className="grid-cards">
            {displayedAlbums.map((album) => {
              const fav = favoriteAlbumIds.includes(album.id);
              const avgRating = getAlbumAverageRating(album.id);
              const year = album.releaseDate ? album.releaseDate.slice(0, 4) : '';
              return (
                <div key={album.id} className="card card-interactive">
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
                        {album.totalTracks
                          ? ` • ${album.totalTracks} ${album.totalTracks === 1 ? 'track' : 'tracks'}`
                          : ''}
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

          {activeError && (
            <div className="alert alert-error" style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <span>{activeError}</span>
              <button type="button" className="btn btn-sm" onClick={handleLoadMore}>
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          <div
            ref={sentinelRef}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '1.5rem 0',
            }}
          >
            {activeLoadingMore ? (
              <p className="muted">Loading more albums...</p>
            ) : activeHasMore ? (
              <button type="button" className="btn" onClick={handleLoadMore}>
                Load More Albums
              </button>
            ) : (
              <p className="muted" style={{ fontSize: '0.85rem' }}>
                All available albums loaded ({displayedAlbums.length}).
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
