import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ProfilePage() {
  const { user, userReviews, favoriteAlbumIds, updateProfile } = useApp();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setDisplayName(user?.displayName || '');
    setBio(user?.bio || '');
  }, [user]);

  if (!user) {
    return (
      <div className="auth-box" style={{ textAlign: 'center' }}>
        <h2 style={{ marginBottom: '0.5rem' }}>You are not logged in</h2>
        <p className="muted" style={{ marginBottom: '1rem' }}>
          Sign in to view and edit your profile details.
        </p>
        <Link to="/auth" className="btn btn-primary">
          Go to Login / Register
        </Link>
      </div>
    );
  }

  const myReviewsCount = userReviews.length;

  async function handleSave(e) {
    e.preventDefault();
    await updateProfile({
      displayName: displayName.trim() || user.displayName,
      bio: bio.trim(),
    });
    setSavedMsg('Profile updated!');
    setTimeout(() => setSavedMsg(''), 2500);
  }

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <h1 className="section-title" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
        User Profile
      </h1>

      <div className="stats-grid">
        <Link to="/journal?tab=reviews" className="stat-card stat-card-link">
          <div className="stat-value">{myReviewsCount}</div>
          <div className="muted">My Reviews</div>
        </Link>
        <Link to="/journal?tab=albums" className="stat-card stat-card-link">
          <div className="stat-value">{favoriteAlbumIds.length}</div>
          <div className="muted">Favorite Albums</div>
        </Link>
      </div>

      <section className="card section">
        <h2 className="section-title" style={{ marginBottom: '1rem' }}>
          User Details
        </h2>
        {savedMsg && <div className="alert">{savedMsg}</div>}
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Username</label>
            <input className="input" value={`@${user.username}`} disabled />
          </div>
          <div className="form-group">
            <label>Display Name</label>
            <input
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label>Bio</label>
            <textarea
              className="textarea"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Save Changes
          </button>
        </form>
      </section>
    </div>
  );
}
