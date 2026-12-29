const { searchAlbums, getAlbumDetails } = require("../services/album.service");

function invalidRequest(res, message) {
  return res.status(400).json({ code: "INVALID_REQUEST", message, data: null });
}

function parseInteger(value) {
  return typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
}

async function search(req, res, next) {
  const query = req.query;
  const { q, type = "all" } = query;
  const limit = parseInteger(query.limit ?? "10");
  const offset = parseInteger(query.offset ?? "0");

  if (
    Object.keys(query).some(
      (name) => !["q", "type", "limit", "offset"].includes(name),
    )
  ) {
    return invalidRequest(
      res,
      "Supported search parameters are q, type, limit and offset.",
    );
  }
  if (typeof q !== "string" || !q.trim()) {
    return invalidRequest(res, "Provide a nonblank search keyword (q).");
  }
  if (!["all", "album", "artist"].includes(type)) {
    return invalidRequest(res, "Use all, album, or artist for type.");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    return invalidRequest(res, "Limit must be an integer from 1 to 10.");
  }
  if (!Number.isInteger(offset) || offset + limit > 1000) {
    return invalidRequest(
      res,
      "Offset must be a nonnegative integer and offset + limit must be at most 1000.",
    );
  }

  try {
    const albums = await searchAlbums({ q: q.trim(), type, limit, offset });
    return res.json({
      code: "SUCCESS",
      message: "Album search successful",
      data: { albums, limit, offset },
    });
  } catch (error) {
    return next(error);
  }
}

async function details(req, res, next) {
  const { albumId } = req.params;

  if (!/^[A-Za-z0-9]{22}$/.test(albumId)) {
    return invalidRequest(
      res,
      "Provide a valid 22-character Spotify album ID.",
    );
  }

  if (Object.keys(req.query).length > 0) {
    return invalidRequest(
      res,
      "Album details does not accept query parameters.",
    );
  }

  try {
    const album = await getAlbumDetails(albumId);

    if (album === null) {
      const error = new Error("Album not found.");
      error.code = "ALBUM_NOT_FOUND";
      return next(error);
    }

    return res.json({
      code: "SUCCESS",
      message: "Album details retrieved successfully",
      data: album,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { search, details };
