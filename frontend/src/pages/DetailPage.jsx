import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, Star, ExternalLink, Disc3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StarRating from '../components/StarRating';

export default function DetailPage() {
  const { type, id } = useParams();
  const location = useLocation();
  const {
    reviews,
    user,
    favoriteAlbumIds,
    toggleFavoriteAlbum,
    addReview,
    getAlbumById,
    getAlbumAverageRating,
    cacheAlbums,
  } = useApp();

  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');

  const stateAlbum = location.state?.album;

  useEffect(() => {
    if (stateAlbum?.id) {
      cacheAlbums([stateAlbum]);
    }
  }, [stateAlbum, cacheAlbums]);

  const item =
    type === 'album'
      ? getAlbumById(id) || (stateAlbum?.id === id ? stateAlbum : null)
      : null;

  if (type !== 'album' || !item) {
    return (
      <div>
        <p className="muted">
          {type !== 'album'
            ? 'Only Spotify albums are currently supported by the backend API.'
            : 'Album not found in cache. Search for it on Explore to load its details from Spotify.'}
        </p>
        <Link to="/explore" className="btn" style={{ marginTop: '1rem' }}>
          Back to Explore
        </Link>
      </div>
    );
  }

  const itemReviews = reviews.filter((r) => r.targetType === 'album' && r.targetId === item.id);
  const avgRating = getAlbumAverageRating(item.id);
  const isFav = favoriteAlbumIds.includes(item.id);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      await addReview({
        targetType: 'album',
        targetId: item.id,
        targetTitle: item.title,
        rating,
        content: content.trim(),
      });
      setContent('');
      setMessage('Review saved to your Music Journal (local browser storage).');
    } catch (err) {
      setMessage(err.message);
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
                {avgRating !== null ? `${avgRating.toFixed(1)} avg` : 'No ratings yet'}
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
                <a
                  href={item.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  <ExternalLink size={16} />
                  Open on Spotify
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="section">
        <h2 className="section-title" style={{ marginBottom: '0.85rem' }}>
          Write a Review
        </h2>
        {message && <div className="alert">{message}</div>}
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
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Post Review
            </button>
          </form>
        ) : (
          <div className="alert">
            Please <Link to="/auth" style={{ textDecoration: 'underline' }}>log in</Link> to post a review.
          </div>
        )}

        <h3 style={{ marginBottom: '0.75rem' }}>Reviews ({itemReviews.length})</h3>
        <div className="review-list">
          {itemReviews.length === 0 ? (
            <p className="muted">No reviews yet. Be the first!</p>
          ) : (
            itemReviews.map((rev) => (
              <div key={rev.id} className="review-card">
                <div className="review-top">
                  <strong>@{rev.username}</strong>
                  <StarRating value={rev.rating} size={15} />
                </div>
                <p>{rev.content}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
