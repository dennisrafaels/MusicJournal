import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Trash2, Bookmark, Disc3, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StarRating from '../components/StarRating';

export default function JournalPage() {
  const {
    user,
    userReviews,
    userReviewsLoading,
    userReviewsError,
    refreshUserReviews,
    albumCache,
    favoriteAlbumIds,
    removeReview,
    toggleFavoriteAlbum,
  } = useApp();

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs = ['reviews', 'albums'];
  const tabParam = searchParams.get('tab');
  const tab = validTabs.includes(tabParam) ? tabParam : 'reviews';
  const setTab = (nextTab) => setSearchParams({ tab: nextTab });
  const [actionError, setActionError] = useState('');

  const favAlbums = favoriteAlbumIds.map((id) => albumCache[id]).filter(Boolean);

  async function handleDelete(rev) {
    setActionError('');
    try {
      await removeReview({ reviewId: rev.reviewId, albumId: rev.albumId });
    } catch (err) {
      setActionError(err?.message || 'Failed to delete review.');
    }
  }

  function openReviewedAlbum(rev, cached) {
    navigate(`/detail/album/${rev.albumId}`, {
      state: { album: cached || undefined, scrollToReviews: true },
    });
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
            My Music Journal
          </h1>
          <p className="muted">
            Your personal album reviews and favorite albums.
          </p>
        </div>
        {user && (
          <button
            type="button"
            className="btn"
            onClick={() => refreshUserReviews()}
            disabled={userReviewsLoading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        )}
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      <div className="tabs">
        <button className={`tab ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
          My Reviews ({userReviews.length})
        </button>
        <button className={`tab ${tab === 'albums' ? 'active' : ''}`} onClick={() => setTab('albums')}>
          Favorite Albums ({favAlbums.length})
        </button>
      </div>

      {tab === 'reviews' && (
        <div className="review-list">
          {!user ? (
            <div className="alert">
              Please <Link to="/auth" style={{ textDecoration: 'underline' }}>log in</Link> to view your reviews.
            </div>
          ) : userReviewsError ? (
            <div className="alert alert-error">{userReviewsError}</div>
          ) : userReviewsLoading && userReviews.length === 0 ? (
            <p className="muted">Loading your reviews...</p>
          ) : userReviews.length === 0 ? (
            <p className="muted">
              No reviews yet. Visit <Link to="/explore" style={{ textDecoration: 'underline' }}>Explore</Link> and rate an album!
            </p>
          ) : (
            userReviews.map((rev) => {
              const cached = albumCache[rev.albumId];
              return (
                <div
                  key={rev.reviewId}
                  className="review-card card-interactive"
                  role="link"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => openReviewedAlbum(rev, cached)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openReviewedAlbum(rev, cached);
                    }
                  }}
                >
                  <div className="review-top">
                    <div>
                      <strong>{cached?.title || `Album ${rev.albumId}`}</strong>
                      {cached?.artistName && (
                        <span className="muted" style={{ fontSize: '0.8rem' }}>
                          {' '}• {cached.artistName}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <StarRating value={rev.rating} size={15} />
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(rev);
                        }}
                        title="Delete review"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <p>{rev.review}</p>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'albums' && (
        <div className="grid-cards">
          {favAlbums.length === 0 ? (
            <p className="muted">
              No favorite albums yet. Visit <Link to="/explore" style={{ textDecoration: 'underline' }}>Explore</Link> to save Spotify albums!
            </p>
          ) : (
            favAlbums.map((album) => (
              <div key={album.id} className="card">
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
                  <div className="card-subtitle">{album.artistName}</div>
                </Link>
                <div className="card-meta">
                  <span style={{ textTransform: 'capitalize' }}>
                    {album.releaseDate ? album.releaseDate.slice(0, 4) : album.albumType}
                  </span>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => toggleFavoriteAlbum(album.id)}
                  >
                    <Bookmark size={13} fill="currentColor" /> Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
