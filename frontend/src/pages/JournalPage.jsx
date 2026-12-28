import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trash2, Download, Bookmark, Disc3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StarRating from '../components/StarRating';
import { exportJournalFile } from '../api/client';

export default function JournalPage() {
  const {
    user,
    reviews,
    albumCache,
    favoriteAlbumIds,
    deleteReview,
    toggleFavoriteAlbum,
    recordAction,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs = ['reviews', 'albums'];
  const tabParam = searchParams.get('tab');
  const tab = validTabs.includes(tabParam) ? tabParam : 'reviews';
  const setTab = (nextTab) => setSearchParams({ tab: nextTab });
  const [exportMsg, setExportMsg] = useState('');

  const myReviews = user ? reviews.filter((r) => r.userId === user.id) : [];
  const favAlbums = favoriteAlbumIds.map((id) => albumCache[id]).filter(Boolean);

  async function handleExport() {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: user?.username || 'guest',
      reviews: myReviews,
      favoriteAlbums: favAlbums.map((a) => ({
        id: a.id,
        title: a.title,
        artist: a.artistName,
        releaseDate: a.releaseDate,
        spotifyUrl: a.spotifyUrl,
      })),
    };
    const res = await exportJournalFile(payload);
    if (res?.saved) {
      recordAction('EXPORT_JOURNAL', { path: res.path });
      setExportMsg(`Exported journal to: ${res.path}`);
    }
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
            My Music Journal
          </h1>
          <p className="muted">
            Your personal reviews and favorite Spotify albums (stored locally until backend journal APIs are added).
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleExport}>
          <Download size={16} />
          Export Journal (JSON)
        </button>
      </div>

      {exportMsg && <div className="alert">{exportMsg}</div>}

      <div className="tabs">
        <button className={`tab ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
          My Reviews ({myReviews.length})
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
          ) : myReviews.length === 0 ? (
            <p className="muted">
              No reviews yet. Visit <Link to="/explore" style={{ textDecoration: 'underline' }}>Explore</Link> and rate an album!
            </p>
          ) : (
            myReviews.map((rev) => (
              <div key={rev.id} className="review-card">
                <div className="review-top">
                  <div>
                    <Link
                      to={`/detail/${rev.targetType}/${rev.targetId}`}
                      style={{ fontWeight: 600, marginRight: '0.5rem' }}
                    >
                      {rev.targetTitle}
                    </Link>
                    <span className="muted" style={{ fontSize: '0.8rem' }}>
                      ({rev.targetType})
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <StarRating value={rev.rating} size={15} />
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => deleteReview(rev.id)}
                      title="Delete review"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <p>{rev.content}</p>
              </div>
            ))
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
