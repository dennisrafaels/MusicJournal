import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Flame, Sparkles, Bookmark, Star, Disc3, User, ListPlus, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import NetflixHoverCard from '../components/NetflixHoverCard';

function uniqueAlbums(list) {
  const seen = new Set();
  const out = [];
  for (const album of list) {
    if (album?.id && !seen.has(album.id)) {
      seen.add(album.id);
      out.push(album);
    }
  }
  return out;
}

export default function HomePage() {
  const {
    user,
    featuredAlbums,
    featuredLoading,
    featuredError,
    refreshFeaturedAlbums,
    newReleaseAlbums,
    newReleasesLoading,
    newReleasesError,
    refreshNewReleases,
    favoriteAlbumIds,
    toggleFavoriteAlbum,
    getAlbumAverageRating,
  } = useApp();
  const navigate = useNavigate();
  const [listenQuery, setListenQuery] = useState('');
  const [hoverPreview, setHoverPreview] = useState(null);
  const openTimerRef = useRef(null);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    const dismissPreview = () => {
      clearTimeout(openTimerRef.current);
      clearTimeout(closeTimerRef.current);
      setHoverPreview(null);
    };
    window.addEventListener('scroll', dismissPreview, { passive: true });
    window.addEventListener('resize', dismissPreview);
    return () => {
      clearTimeout(openTimerRef.current);
      clearTimeout(closeTimerRef.current);
      window.removeEventListener('scroll', dismissPreview);
      window.removeEventListener('resize', dismissPreview);
    };
  }, []);

  function handleTileEnter(album, e) {
    clearTimeout(closeTimerRef.current);
    clearTimeout(openTimerRef.current);
    const target = e.currentTarget;
    openTimerRef.current = setTimeout(() => {
      const rect = target.getBoundingClientRect();
      setHoverPreview({ album, rect });
    }, 200);
  }

  function handleTileLeave() {
    clearTimeout(openTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setHoverPreview(null);
    }, 140);
  }

  function handleCardEnter() {
    clearTimeout(closeTimerRef.current);
  }

  function handleCardLeave() {
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setHoverPreview(null);
    }, 100);
  }

  function handleListenSubmit(e) {
    e.preventDefault();
    const q = listenQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}&type=all` : '/explore');
  }

  const hotAlbums = featuredAlbums.slice(0, 10);
  const monthlyNewReleases = newReleaseAlbums.slice(0, 10);
  const marqueeSource = uniqueAlbums([...hotAlbums, ...monthlyNewReleases]);
  const topMarqueeItems = marqueeSource.length > 0 ? [...marqueeSource, ...marqueeSource] : [];
  const bottomMarqueeItems =
    marqueeSource.length > 0 ? [...marqueeSource, ...marqueeSource].reverse() : [];

  const renderAlbumGrid = (albums) => (
    <div className="grid-cards grid-cards-home">
      {albums.map((album) => {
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
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                className={`btn btn-sm ${fav ? 'btn-purple' : ''}`}
                onClick={() => toggleFavoriteAlbum(album.id, album)}
                title={fav ? 'Remove from Favorite Albums' : 'Add to Favorite Albums'}
              >
                <Bookmark size={13} fill={fav ? 'currentColor' : 'none'} />
              </motion.button>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div>
      <section className="sr-hero">
        <span className="sr-hero-pill">
          <Disc3 size={14} />
          Music Journal • Rank, Review &amp; Catalog
        </span>
        <h1>
          Rank &amp; journal your{' '}
          <span className="sr-hero-gradient">favorite Spotify albums.</span>
        </h1>
        <p>
          Search live releases from Spotify, rate and review albums, and keep your personal
          music journal organized in one place.
        </p>
        <div className="sr-hero-actions">
          <Link to="/explore" className="btn btn-primary">
            Start Exploring
          </Link>
          <Link to="/journal" className="btn">
            Open My Journal
          </Link>
        </div>
      </section>

      {marqueeSource.length > 0 && (
        <div
          className={`marquee-wrap ${hoverPreview ? 'marquee-paused' : ''}`}
          aria-label="Hot and new Spotify albums"
        >
          <div className="marquee-row marquee-row-left">
            {topMarqueeItems.map((album, idx) => (
              <Link
                key={`top-${album.id}-${idx}`}
                to={`/detail/album/${album.id}`}
                state={{ album }}
                className="marquee-tile"
                onMouseEnter={(e) => handleTileEnter(album, e)}
                onMouseLeave={handleTileLeave}
              >
                {album.coverUrl ? (
                  <img src={album.coverUrl} alt={album.title} />
                ) : (
                  <div style={{ width: '100%', aspectRatio: '1', display: 'grid', placeItems: 'center' }}>
                    <Disc3 size={32} color="#8274ec" />
                  </div>
                )}
                <span>{album.title}</span>
              </Link>
            ))}
          </div>
          <div className="marquee-row marquee-row-right">
            {bottomMarqueeItems.map((album, idx) => (
              <Link
                key={`bot-${album.id}-${idx}`}
                to={`/detail/album/${album.id}`}
                state={{ album }}
                className="marquee-tile"
                onMouseEnter={(e) => handleTileEnter(album, e)}
                onMouseLeave={handleTileLeave}
              >
                {album.coverUrl ? (
                  <img src={album.coverUrl} alt={album.title} />
                ) : (
                  <div style={{ width: '100%', aspectRatio: '1', display: 'grid', placeItems: 'center' }}>
                    <Disc3 size={32} color="#8274ec" />
                  </div>
                )}
                <span>{album.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <NetflixHoverCard
        preview={hoverPreview}
        onMouseEnter={handleCardEnter}
        onMouseLeave={handleCardLeave}
        onClose={() => setHoverPreview(null)}
      />

      <section className="listen-card" aria-label="Quick music journal actions">
        <form onSubmit={handleListenSubmit} className="listen-top">
          <Link
            to={user ? '/profile' : '/auth'}
            className="listen-avatar"
            title={user ? `@${user.username}` : 'Sign in'}
          >
            {user ? (
              <span>{(user.displayName || user.username).charAt(0).toUpperCase()}</span>
            ) : (
              <User size={20} />
            )}
          </Link>
          <input
            type="text"
            className="listen-input"
            placeholder="What have you been listening to?"
            value={listenQuery}
            onChange={(e) => setListenQuery(e.target.value)}
          />
        </form>
        <div className="listen-divider" />
        <div className="listen-actions">
          <Link to="/explore" className="listen-action-btn">
            <Star size={18} fill="#f59e0b" color="#f59e0b" />
            <span>Rate an album</span>
          </Link>
          <Link to="/journal?tab=albums" className="listen-action-btn">
            <ListPlus size={18} color="#8274ec" />
            <span>Start a new list</span>
          </Link>
        </div>
      </section>

      <motion.section
        className="section"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="section-header">
          <h2 className="section-title">
            <Flame size={20} color="#8274ec" />
            Hot &amp; Popular Albums
          </h2>
          <Link to="/explore" className="section-link">
            Search all albums →
          </Link>
        </div>

        {featuredError && (
          <div className="alert alert-error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <span>{featuredError}</span>
            <button type="button" className="btn btn-sm" onClick={refreshFeaturedAlbums}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {featuredLoading && !featuredError && (
          <p className="muted">Loading hot albums from Spotify API...</p>
        )}

        {!featuredLoading && !featuredError && hotAlbums.length === 0 && (
          <p className="muted">No albums returned yet.</p>
        )}

        {!featuredLoading && hotAlbums.length > 0 && renderAlbumGrid(hotAlbums)}
      </motion.section>

      <motion.section
        className="section"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="section-header">
          <h2 className="section-title">
            <Sparkles size={20} color="#c27aff" />
            New Releases This Month
          </h2>
          <Link to="/explore" className="section-link">
            Browse Explore →
          </Link>
        </div>

        {newReleasesError && (
          <div className="alert alert-error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <span>{newReleasesError}</span>
            <button type="button" className="btn btn-sm" onClick={refreshNewReleases}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {newReleasesLoading && !newReleasesError && (
          <p className="muted">Loading brand-new releases from Spotify API...</p>
        )}

        {!newReleasesLoading && !newReleasesError && monthlyNewReleases.length === 0 && (
          <p className="muted">No new releases returned yet.</p>
        )}

        {!newReleasesLoading && monthlyNewReleases.length > 0 && renderAlbumGrid(monthlyNewReleases)}
      </motion.section>
    </div>
  );
}
