const express = require("express");
const { search, details } = require("../controllers/album.controller");

const router = express.Router();

router.get("/search", search);
router.get("/:albumId", details);

router.use((error, _req, res, _next) => {
  if (error.code === "ALBUM_NOT_FOUND") {
    return res.status(404).json({
      code: "ALBUM_NOT_FOUND",
      message: "Album not found.",
      data: null,
    });
  }
  if (error.status === 429) {
    if (error.retryAfter) {
      res.set("Retry-After", error.retryAfter);
      res.append("Access-Control-Expose-Headers", "Retry-After");
    }
    return res.status(429).json({
      code: "SPOTIFY_RATE_LIMITED",
      message: "Spotify rate limit reached. Please try again later.",
      data: null,
    });
  }

  if (
    error.code === "SPOTIFY_AUTH_ERROR" ||
    error.status === 401 ||
    error.status === 403
  ) {
    return res.status(503).json({
      code: "SPOTIFY_UNAVAILABLE",
      message: "Spotify access is currently unavailable.",
      data: null,
    });
  }

  return res.status(502).json({
    code: "SPOTIFY_ERROR",
    message: 'Unable to retrieve album data from Spotify.',
    data: null,
  });
});

module.exports = router;
