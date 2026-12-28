import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isElectron, readElectronLogs, openElectronLogFolder } from '../api/client';

export default function ProfilePage() {
  const { user, reviews, favoriteAlbumIds, browserLogs, updateProfile } = useApp();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savedMsg, setSavedMsg] = useState('');
  const [diskLogs, setDiskLogs] = useState(null);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
    setBio(user?.bio || '');
  }, [user]);

  async function loadDiskLogs() {
    const res = await readElectronLogs();
    if (res) setDiskLogs(res);
  }

  useEffect(() => {
    if (isElectron()) loadDiskLogs();
  }, [browserLogs.length]);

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

  const myReviewsCount = reviews.filter((r) => r.userId === user.id).length;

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

      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Client Activity Log</h2>
            <p className="muted" style={{ fontSize: '0.82rem' }}>
              {isElectron()
                ? `Saved locally via Electron IPC: ${diskLogs?.logPath || 'music-journal-activity.log'}`
                : 'Browser preview mode (run via Electron to write directly to local disk via IPC).'}
            </p>
          </div>
          {isElectron() && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-sm" onClick={loadDiskLogs}>
                <RefreshCw size={14} /> Refresh
              </button>
              <button className="btn btn-sm" onClick={openElectronLogFolder}>
                <FolderOpen size={14} /> Open Folder
              </button>
            </div>
          )}
        </div>
        <pre className="log-box">
          {isElectron() && diskLogs?.content
            ? diskLogs.content
            : browserLogs.length > 0
              ? browserLogs.join('\n')
              : 'No actions recorded yet. Try searching Spotify albums or posting a review!'}
        </pre>
      </section>
    </div>
  );
}
