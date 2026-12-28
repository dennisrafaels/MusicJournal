import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Check, ChevronDown, Star, ExternalLink, Disc3 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function NetflixHoverCard({ preview, onMouseEnter, onMouseLeave, onClose }) {
  const { favoriteAlbumIds, toggleFavoriteAlbum, getAlbumAverageRating } = useApp();

  if (!preview?.album) return null;

  const { album, rect } = preview;
  const cardWidth = 300;
  const estimatedHeight = 340;
  const pad = 14;

  const centerX = rect.left + rect.width / 2;
  const left = Math.max(pad, Math.min(window.innerWidth - cardWidth - pad, centerX - cardWidth / 2));
  const centerY = rect.top + rect.height / 2;
  const top = Math.max(72, Math.min(window.innerHeight - estimatedHeight - pad, centerY - estimatedHeight / 2));

  const isFav = favoriteAlbumIds.includes(album.id);
  const avgRating = getAlbumAverageRating(album.id);
  const year = album.releaseDate ? album.releaseDate.slice(0, 4) : '';

  return (
    <AnimatePresence>
      <motion.div
        key={`${album.id}-${rect.left}`}
        className="nf-hover-card"
        style={{ left, top, width: cardWidth }}
        initial={{ opacity: 0, scale: 0.86, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.88, y: 4 }}
        transition={{ type: 'spring', stiffness: 440, damping: 28 }}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <div className="nf-cover-wrap">
          {album.coverUrl ? (
            <img src={album.coverUrl} alt={album.title} className="nf-cover" />
          ) : (
            <div className="nf-cover" style={{ display: 'grid', placeItems: 'center', background: 'rgba(130, 116, 236, 0.14)' }}>
              <Disc3 size={42} color="#8274ec" />
            </div>
          )}
          <span className="nf-type-pill" style={{ textTransform: 'capitalize' }}>
            {album.albumType || 'album'}
          </span>
        </div>

        <div className="nf-body">
          <div className="nf-actions">
            <div className="nf-actions-left">
              <button
                type="button"
                className={`nf-circle-btn ${isFav ? 'active-purple' : ''}`}
                onClick={() => toggleFavoriteAlbum(album.id, album)}
                title={isFav ? 'Remove from Favorite Albums' : 'Add to Favorite Albums'}
              >
                {isFav ? <Check size={16} /> : <Plus size={16} />}
              </button>
              {album.spotifyUrl && (
                <a
                  href={album.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="nf-circle-btn"
                  title="Open on Spotify"
                >
                  <ExternalLink size={15} />
                </a>
              )}
            </div>

            <Link
              to={`/detail/album/${album.id}`}
              state={{ album }}
              className="nf-circle-btn"
              onClick={onClose}
              title="Open full details & reviews"
            >
              <ChevronDown size={17} />
            </Link>
          </div>

          <div className="nf-title">{album.title}</div>
          <div className="nf-subtitle">{album.artistName}</div>

          <div className="nf-meta-row">
            {avgRating !== null && (
              <span className="rating-pill" style={{ fontSize: '0.74rem', padding: '0.1rem 0.45rem' }}>
                <Star size={12} fill="#f59e0b" color="#f59e0b" />
                {avgRating.toFixed(1)}
              </span>
            )}
            {year && <span className="nf-chip">{year}</span>}
            {album.totalTracks && (
              <span className="nf-chip nf-chip-genre">{album.totalTracks} tracks</span>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
