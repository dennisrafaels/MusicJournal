const express = require("express");
const {
  create,
  listByAlbum,
  listByUser,
  update,
  remove,
} = require("../controllers/review.controller");

const router = express.Router();

router.post("/albums/:albumId/reviews", express.json(), create);
router.get("/albums/:albumId/reviews", listByAlbum);
router.put("/reviews/:reviewId", express.json(), update);
router.get("/users/:userId/reviews", listByUser);
router.delete("/reviews/:reviewId", remove);

router.use((error, _req, res, _next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      code: "INVALID_REQUEST",
      message: "Send a valid JSON request body.",
      data: null,
    });
  }

  const statusByCode = {
    INVALID_REQUEST: 400,
    REVIEW_OWNER_MISMATCH: 403,
    USER_NOT_FOUND: 404,
    REVIEW_NOT_FOUND: 404,
    REVIEW_ALREADY_EXISTS: 409,
  };

  const status = statusByCode[error.code];
  if (status) {
    return res.status(status).json({
      code: error.code,
      message: error.message,
      data: null,
    });
  }

  console.error("Review request failed.", error.code || error.name);
  return res.status(500).json({
    code: "INTERNAL_SERVER_ERROR",
    message: "Internal server error",
    data: null,
  });
});

module.exports = router;
