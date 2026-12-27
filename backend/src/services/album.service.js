const { spotifyRequest } = require("../integrations/spotify.client");

function normalizeAlbum(album) {
  const artists = Array.isArray(album.artists) ? album.artists : [];
  const images = Array.isArray(album.images) ? album.images : [];

  return {
    albumId: album.id,
    name: album.name ?? null,
    artists: artists.filter(Boolean).map((artist) => ({
      artistId: artist.id ?? null,
      name: artist.name ?? null,
    })),
    imageUrl: images.find((image) => image?.url)?.url ?? null,
    releaseDate: album.release_date ?? null,
    albumType: album.album_type ?? null,
    totalTracks: album.total_tracks ?? null,
    spotifyUrl: album.external_urls?.spotify ?? null,
  };
}

async function searchAlbums({ q, type, limit, offset }) {
  const result = await spotifyRequest("/search", {
    q: type === "all" ? q : `${type}:${q}`,
    type: "album",
    market: "TW",
    limit,
    offset,
  });

  const albums = result?.albums?.items;
  if (!Array.isArray(albums)) {
    throw new Error("Unexpected Spotify search response.");
  }

  return albums
    .filter((album) => typeof album?.id === "string" && album.id.trim())
    .map(normalizeAlbum);
}

module.exports = { searchAlbums };
