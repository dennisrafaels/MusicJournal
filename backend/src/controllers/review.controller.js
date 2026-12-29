const reviewService = require("../services/review.service");

async function create(req, res, next) {
  const { albumId } = req.params;
  const { userId, rating, review } = req.body ?? {};

  try {
    const created = await reviewService.createReview({
      albumId,
      userId,
      rating,
      review,
    });

    return res.status(201).json({
      code: "SUCCESS",
      message: "Review created successfully",
      data: created,
    });
  } catch (error) {
    return next(error);
  }
}

async function listByAlbum(req, res, next) {
  try {
    const result = await reviewService.getAlbumReviews(req.params.albumId);

    return res.json({
      code: "SUCCESS",
      message: "Album reviews retrieved successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  const { reviewId } = req.params;
  const { userId, rating, review } = req.body ?? {};

  if (!/^\d+$/.test(reviewId)) {
    return res.status(400).json({
      code: "INVALID_REQUEST",
      message: "Provide a positive integer reviewId.",
      data: null,
    });
  }

  try {
    const updated = await reviewService.updateReview({
      reviewId: Number(reviewId),
      userId,
      rating,
      review,
    });

    return res.json({
      code: "SUCCESS",
      message: "Review updated successfully",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, listByAlbum, update };