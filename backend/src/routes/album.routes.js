const express = require('express');
const { search } = require('../controllers/album.controller');

const router = express.Router();

router.get('/search', search);

router.use((error, _req, res, _next) => {
  if (error.status === 429) {
    if (error.retryAfter) {
      res.set('Retry-After', error.retryAfter);
      res.append('Access-Control-Expose-Headers', 'Retry-After');
    }
    return res.status(429).json({
      code: 'SPOTIFY_RATE_LIMITED',
      message: 'Spotify rate limit reached. Please try again later.',
      data: null,
    });
  }

  if (error.code === 'SPOTIFY_AUTH_ERROR' || error.status === 401 || error.status === 403) {
    return res.status(503).json({
      code: 'SPOTIFY_UNAVAILABLE',
      message: 'Spotify access is currently unavailable.',
      data: null,
    });
  }

  return res.status(502).json({
    code: 'SPOTIFY_ERROR',
    message: 'Unable to retrieve search results from Spotify.',
    data: null,
  });
});

module.exports = router;
