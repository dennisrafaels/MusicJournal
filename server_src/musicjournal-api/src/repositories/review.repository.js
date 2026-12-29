async function createReview({ userId, albumId, rating, review }) {
  const pool = require('../config/db');
  const [result] = await pool.execute(
    `INSERT INTO reviews (user_id, spotify_album_id, rating, review)
     VALUES (?, ?, ?, ?)`,
    [userId, albumId, rating, review],
  );

  return { reviewId: result.insertId, userId, albumId, rating, review };
}

async function findReviewsByAlbumId(albumId) {
  const pool = require('../config/db');
  const [rows] = await pool.execute(
    `SELECT
       r.id AS reviewId,
       r.user_id AS userId,
       u.display_name AS displayName,
       r.spotify_album_id AS albumId,
       r.rating,
       r.review,
       r.created_at AS createdAt,
       r.updated_at AS updatedAt,
       AVG(r.rating) OVER () AS averageRating,
       COUNT(*) OVER () AS reviewCount
     FROM reviews AS r
     JOIN users AS u ON u.id = r.user_id
     WHERE r.spotify_album_id = ?
     ORDER BY r.created_at DESC, r.id DESC`,
    [albumId],
  );

  if (rows.length === 0) {
    return { reviews: [], averageRating: null, reviewCount: 0 };
  }

  const averageRating = Number(rows[0].averageRating);
  const reviewCount = Number(rows[0].reviewCount);
  const reviews = rows.map(({ averageRating, reviewCount, ...review }) => review);

  return { reviews, averageRating, reviewCount };
}

async function findReviewById(reviewId) {
  const pool = require('../config/db');
  const [rows] = await pool.execute(
    `SELECT
       id AS reviewId,
       user_id AS userId,
       spotify_album_id AS albumId,
       rating,
       review,
       created_at AS createdAt,
       updated_at AS updatedAt
     FROM reviews
     WHERE id = ?`,
    [reviewId],
  );

  return rows[0];
}

async function updateReview({ reviewId, userId, rating, review }) {
  const pool = require('../config/db');
  const [result] = await pool.execute(
    `UPDATE reviews
     SET rating = ?, review = ?
     WHERE id = ? AND user_id = ?`,
    [rating, review, reviewId, userId],
  );

  return result.affectedRows;
}

async function findReviewsByUserId(userId) {
  const pool = require('../config/db');
  const [rows] = await pool.execute(
    `SELECT
       r.id AS reviewId,
       r.user_id AS userId,
       u.display_name AS displayName,
       r.spotify_album_id AS albumId,
       r.rating,
       r.review,
       r.created_at AS createdAt,
       r.updated_at AS updatedAt
     FROM reviews AS r
     JOIN users AS u ON u.id = r.user_id
     WHERE r.user_id = ?
     ORDER BY r.created_at DESC, r.id DESC`,
    [userId],
  );

  return { reviews: rows, reviewCount: rows.length };
}

async function deleteReview({ reviewId, userId }) {
  const pool = require('../config/db');
  const [result] = await pool.execute(
    'DELETE FROM reviews WHERE id = ? AND user_id = ?',
    [reviewId, userId],
  );

  return result.affectedRows;
}

module.exports = {
  createReview,
  findReviewsByAlbumId,
  findReviewsByUserId,
  findReviewById,
  updateReview,
  deleteReview,
};