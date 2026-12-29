const reviewRepository = require("../repositories/review.repository");

function reviewError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function validateAlbumId(albumId) {
  if (typeof albumId !== "string" || !/^[A-Za-z0-9]{22}$/.test(albumId)) {
    throw reviewError("INVALID_REQUEST", "Provide a valid Spotify album ID.");
  }
}

function validateId(value, field) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw reviewError(
      "INVALID_REQUEST",
      `Provide a positive integer ${field}.`,
    );
  }
}

async function findOwnedReview(reviewId, userId) {
  const existing = await reviewRepository.findReviewById(reviewId);

  if (!existing) {
    throw reviewError("REVIEW_NOT_FOUND", "Review not found.");
  }

  if (existing.userId !== userId) {
    throw reviewError(
      "REVIEW_OWNER_MISMATCH",
      "The user does not own this review.",
    );
  }

  return existing;
}

function validateReview({ userId, rating, review }) {
  validateId(userId, "userId");

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw reviewError(
      "INVALID_REQUEST",
      "Rating must be an integer from 1 to 5.",
    );
  }

  if (typeof review !== "string" || !review.trim()) {
    throw reviewError("INVALID_REQUEST", "Provide a nonblank written review.");
  }

  const cleanReview = review.trim();
  if (Buffer.byteLength(cleanReview, "utf8") > 65535) {
    throw reviewError(
      "INVALID_REQUEST",
      "Review exceeds the MySQL TEXT size limit.",
    );
  }

  return { userId, rating, review: cleanReview };
}

async function createReview({ albumId, userId, rating, review }) {
  validateAlbumId(albumId);
  const fields = validateReview({ userId, rating, review });

  try {
    return await reviewRepository.createReview({ albumId, ...fields });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw reviewError(
        "REVIEW_ALREADY_EXISTS",
        "You have already reviewed this album.",
      );
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      throw reviewError("USER_NOT_FOUND", "User not found.");
    }

    throw error;
  }
}

async function getAlbumReviews(albumId) {
  validateAlbumId(albumId);
  return reviewRepository.findReviewsByAlbumId(albumId);
}

async function updateReview({ reviewId, userId, rating, review }) {
  validateId(userId, "userId");

  const fields = validateReview({ userId, rating, review });
  const existing = await reviewRepository.findReviewById(reviewId);

  if (!existing) {
    throw reviewError("REVIEW_NOT_FOUND", "Review not found.");
  }

  if (existing.userId !== userId) {
    throw reviewError(
      "REVIEW_OWNER_MISMATCH",
      "The user does not own this review.",
    );
  }

  if (existing.rating === fields.rating && existing.review === fields.review) {
    return existing;
  }

  await reviewRepository.updateReview({ reviewId, ...fields });

  const updated = await reviewRepository.findReviewById(reviewId);
  if (!updated) {
    throw reviewError("REVIEW_NOT_FOUND", "Review not found.");
  }

  return updated;
}

async function getUserReviews(userId) {
  validateId(userId, "userId");
  return reviewRepository.findReviewsByUserId(userId);
}

async function deleteReview({ reviewId, userId }) {
  validateId(reviewId, "reviewId");
  validateId(userId, "userId");

  await findOwnedReview(reviewId, userId);

  const affectedRows = await reviewRepository.deleteReview({
    reviewId,
    userId,
  });

  if (affectedRows === 0) {
    throw reviewError("REVIEW_NOT_FOUND", "Review not found.");
  }

  return { reviewId };
}

module.exports = {
  createReview,
  getAlbumReviews,
  getUserReviews,
  updateReview,
  deleteReview,
};
