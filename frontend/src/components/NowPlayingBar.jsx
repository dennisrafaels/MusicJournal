import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, X, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function NowPlayingBar() {
  const { playingTrack, stopAudio } = useApp();

  return (
    <AnimatePresence>
      {playingTrack && (
        <motion.div
          className="now-playing-bar"
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        >
          <img src={playingTrack.coverUrl} alt={playingTrack.title} className="now-playing-cover" />
          <div className="now-playing-info">
            <div className="now-playing-label">
              <Volume2 size={13} /> 30s Preview Playing
            </div>
            <Link to={`/detail/track/${playingTrack.id}`} className="now-playing-title">
              {playingTrack.title}
            </Link>
            <div className="now-playing-artist">{playingTrack.artistName}</div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={stopAudio}
            title="Stop preview"
          >
            <Pause size={14} fill="currentColor" />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={stopAudio}
            aria-label="Close player"
          >
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
