import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Star,
  ExternalLink,
  Disc3,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StarRating from '../components/StarRating';
import { formatDuration } from '../api/client';

export default function DetailPage() {
  const { type, id } = useParams();
  const location = useLocation();
  const {
    user,
    favoriteAlbumIds,
    toggleFavoriteAlbum,
    getAlbumById,
    cacheAlbums,
    loadAlbumDetails,
    loadAlbumReviews,
    albumReviewsMap,
    submitReview,
    editReview,
    removeReview,
  } = useApp();

  const stateAlbum = location.state?.album;
  const shouldScrollToReviews = Boolean(location.state?.scrollToReviews);
  const reviewsSectionRef = useRef(null);
  const hasScrolledToReviewsRef = useRef(false);

  const [detailsLoading, setDetailsLoading] = useState(type === 'album');
  const [detailsError, setDetailsError] = useState('');
  const [reviewsLoading, setReviewsLoading] = useState(type === 'album');
  const [reviewsError, setReviewsError] = useState('');

  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (stateAlbum?.id) {
      cacheAlbums([stateAlbum]);
    }
  }, [stateAlbum, cacheAlbums]);

  const fetchDetailsAndReviews = useCallback(
    async (signal) => {
      if (type !== 'album' || !id) return;

      setDetailsLoading(true);
      setDetailsError('');
      setReviewsLoading(true);
      setReviewsError('');

      loadAlbumDetails(id, { signal })
        .catch((err) => {
          if (err?.name === 'AbortError' || signal?.aborted) return;
          setDetailsError(err?.message || 'Unable to load full album details.');
        })
        .finally(() => {
          if (!signal?.aborted) setDetailsLoading(false);
        });

      loadAlbumReviews(id, { signal })
        .catch((err) => {
          if (err?.name === 'AbortError' || signal?.aborted) return;
          setReviewsError(err?.message || 'Unable to load album reviews.');
        })
        .finally(() => {
          if (!signal?.aborted) setReviewsLoading(false);
        });
    },
    [type, id, loadAlbumDetails, loadAlbumReviews]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchDetailsAndReviews(controller.signal);
    return () => controller.abort();
  }, [fetchDetailsAndReviews]);

  const item =
    type === 'album'
      ? getAlbumById(id) || (stateAlbum?.id === id ? stateAlbum : null)
      : null;

  const albumReviewData = albumReviewsMap[id] || {
    reviews: [],
    averageRating: null,
    reviewCount: 0,
  };
  const itemReviews = albumReviewData.reviews;
  const avgRating = albumReviewData.averageRating;
  const myReview = user?.userId
    ? itemReviews.find((r) => Number(r.userId) === Number(user.userId)) || null
    : null;

  useEffect(() => {
    hasScrolledToReviewsRef.current = false;
  }, [id, shouldScrollToReviews]);

  useEffect(() => {
    if (
      shouldScrollToReviews &&
      !hasScrolledToReviewsRef.current &&
      !detailsLoading &&
      !reviewsLoading &&
      reviewsSectionRef.current
    ) {
      hasScrolledToReviewsRef.current = true;
      reviewsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [shouldScrollToReviews, detailsLoading, reviewsLoading]);

  // Keep form synced with user's existing server review (for Edit mode)
  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setReviewText(myReview.review);
    } else {
      setRating(5);
      setReviewText('');
    }
  }, [myReview?.reviewId, myReview?.rating, myReview?.review]);

  if (type !== 'album') {
    return (
      <div>
        <p className="muted">Only Spotify albums are supported right now.</p>
        <Link to="/explore" className="btn" style={{ marginTop: '1rem' }}>
          Back to Explore
        </Link>
      </div>
    );
  }

  if (!item && detailsLoading) {
    return (
      <div>
        <Link to="/explore" className="btn btn-sm" style={{ marginBottom: '1.25rem' }}>
          <ArrowLeft size={14} />
          Back to Explore
        </Link>
        <p className="muted">Loading album details and tracklist from Spotify API...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div>
        <Link to="/explore" className="btn btn-sm" style={{ marginBottom: '1.25rem' }}>
          <ArrowLeft size={14} />
          Back to Explore
        </Link>
        <div className="alert alert-error">
          {detailsError || 'Album not found.'}
        </div>
      </div>
    );
  }

  const isFav = favoriteAlbumIds.includes(item.id);
  const tracks = Array.isArray(item.tracks) ? item.tracks : [];

  async function handleSubmit(e) {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmitting(true);
    setMessage('');
    setErrorMsg('');
    try {
      if (myReview) {
        await editReview({
          reviewId: myReview.reviewId,
          albumId: item.id,
          rating,
          review: reviewText.trim(),
        });
        setMessage('Review updated!');
      } else {
        await submitReview({
          albumId: item.id,
          rating,
          review: reviewText.trim(),
        });
        setMessage('Review posted!');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save review.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reviewId) {
    setSubmitting(true);
    setMessage('');
    setErrorMsg('');
    try {
      await removeReview({ reviewId, albumId: item.id });
      setMessage('Review deleted.');
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <Link to="/explore" className="btn btn-sm" style={{ marginBottom: '1.25rem' }}>
        <ArrowLeft size={14} />
        Back to Explore
      </Link>

      <div className="detail-card">
        <div className="detail-header">
          {item.coverUrl ? (
            <img src={item.coverUrl} alt={item.title} className="detail-cover" />
          ) : (
            <div
              className="detail-cover"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(130, 116, 236, 0.12)',
              }}
            >
              <Disc3 size={56} color="#8274ec" />
            </div>
          )}
          <div className="detail-info">
            <span className="sr-hero-pill" style={{ width: 'fit-content', marginBottom: 0, textTransform: 'capitalize' }}>
              {item.albumType || 'album'}
              {item.totalTracks ? ` • ${item.totalTracks} tracks` : ''}
            </span>
            <h1 style={{ fontSize: '2rem', letterSpacing: '-0.03em' }}>{item.title}</h1>
            <p className="muted">
              {item.artistName}
              {item.releaseDate ? ` • Released ${item.releaseDate}` : ''}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
              <span className="rating-pill" style={{ fontSize: '0.92rem', padding: '0.3rem 0.7rem' }}>
                <Star size={15} fill={avgRating !== null ? '#f59e0b' : 'none'} color="#f59e0b" />
                {avgRating !== null
                  ? `${avgRating.toFixed(1)} avg (${albumReviewData.reviewCount})`
                  : 'No ratings yet'}
              </span>
              <button
                type="button"
                className={`btn ${isFav ? 'btn-purple' : 'btn-primary'}`}
                onClick={() => toggleFavoriteAlbum(item.id, item)}
              >
                <Bookmark size={16} fill={isFav ? 'currentColor' : 'none'} />
                {isFav ? 'Favorited Album' : 'Add to Favorite Albums'}
              </button>
              {item.spotifyUrl && (
                <a href={item.spotifyUrl} target="_blank" rel="noreferrer" className="btn">
                  <ExternalLink size={16} />
                  Open on Spotify
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Tracklist from GET /api/albums/:albumId */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">
            Tracklist {tracks.length > 0 ? `(${tracks.length})` : ''}
          </h2>
          {detailsError && (
            <button type="button" className="btn btn-sm" onClick={() => fetchDetailsAndReviews()}>
              <RefreshCw size={14} /> Retry
            </button>
          )}
        </div>

        {detailsError && <div className="alert alert-error">{detailsError}</div>}

        {detailsLoading && tracks.length === 0 ? (
          <p className="muted">Loading tracklist...</p>
        ) : tracks.length === 0 ? (
          <p className="muted">No tracks available for this album.</p>
        ) : (
          <div className="track-list">
            {tracks.map((track, idx) => (
              <div key={track.trackId || idx} className="track-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', minWidth: 0 }}>
                  <span>
                    <strong style={{ marginRight: '0.5rem' }}>
                      {track.trackNumber ?? idx + 1}.
                    </strong>
                    {track.name}
                  </span>
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    {track.artistName}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                  {track.durationMs !== null && (
                    <span className="muted" style={{ fontSize: '0.85rem' }}>
                      {formatDuration(track.durationMs)}
                    </span>
                  )}
                  {track.spotifyUrl && (
                    <a
                      href={track.spotifyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm"
                      title="Open track on Spotify"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Server-Synced Reviews */}
      <section className="section" ref={reviewsSectionRef}>
        <div className="section-header">
          <h2 className="section-title">
            {myReview ? 'Edit Your Review' : 'Write a Review'}
          </h2>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => fetchDetailsAndReviews()}
            disabled={reviewsLoading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {message && <div className="alert">{message}</div>}
        {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

        {user ? (
          <form onSubmit={handleSubmit} className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label>Your Rating</label>
              <StarRating value={rating} onChange={setRating} size={22} />
            </div>
            <div className="form-group">
              <label>Review</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder={`What did you think of ${item.title}?`}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting
                  ? 'Saving...'
                  : myReview
                    ? 'Update Review'
                    : 'Post Review'}
              </button>
              {myReview && (
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={submitting}
                  onClick={() => handleDelete(myReview.reviewId)}
                >
                  <Trash2 size={15} />
                  Delete Review
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="alert">
            Please <Link to="/auth" style={{ textDecoration: 'underline' }}>log in</Link> to post a review.
          </div>
        )}

        <h3 style={{ marginBottom: '0.75rem' }}>
          Community Reviews ({albumReviewData.reviewCount})
        </h3>
        {reviewsError && <div className="alert alert-error">{reviewsError}</div>}
        {reviewsLoading && itemReviews.length === 0 ? (
          <p className="muted">Loading reviews...</p>
        ) : itemReviews.length === 0 ? (
          <p className="muted">No reviews yet. Be the first!</p>
        ) : (
          <div className="review-list">
            {itemReviews.map((rev) => {
              const isOwner = user?.userId && Number(rev.userId) === Number(user.userId);
              return (
                <div key={rev.reviewId} className="review-card">
                  <div className="review-top">
                    <strong>{rev.displayName || `User #${rev.userId}`}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <StarRating value={rev.rating} size={15} />
                      {isOwner && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          disabled={submitting}
                          onClick={() => handleDelete(rev.reviewId)}
                          title="Delete your review"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                  <p>{rev.review}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
