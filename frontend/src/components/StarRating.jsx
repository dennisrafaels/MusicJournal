import React from 'react';
import { Star } from 'lucide-react';

export default function StarRating({ value = 0, onChange, size = 18 }) {
  return (
    <div className="stars" aria-label={`Rating: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (!onChange) {
          return (
            <Star
              key={star}
              size={size}
              fill={filled ? '#f59e0b' : 'none'}
              color={filled ? '#f59e0b' : '#64748b'}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            className={`star-btn ${filled ? 'filled' : ''}`}
            onClick={() => onChange(star)}
            title={`Rate ${star} star${star > 1 ? 's' : ''}`}
          >
            <Star size={size} fill={filled ? '#f59e0b' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
