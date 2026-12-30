const { spotifyRequest } = require("../integrations/spotify.client");

function withOptionalMarket(query = {}) {
  const market = process.env.SPOTIFY_MARKET?.trim();
  return market ? { ...query, market } : query;
}

function normalizeArtists(artists) {
  if (!Array.isArray(artists)) return [];

  return artists.filter(Boolean).map((artist) => ({
    artistId: artist.id ?? null,
    name: artist.name ?? null,
  }));
}

function normalizeAlbum(album) {
  const artists = Array.isArray(album.artists) ? album.artists : [];
  const images = Array.isArray(album.images) ? album.images : [];

  return {
    albumId: album.id,
    name: album.name ?? null,
    artists: normalizeArtists(album.artists),
    imageUrl: images.find((image) => image?.url)?.url ?? null,
    releaseDate: album.release_date ?? null,
    albumType: album.album_type ?? null,
    totalTracks: album.total_tracks ?? null,
    spotifyUrl: album.external_urls?.spotify ?? null,
  };
}

function normalizeTrack(track) {
  if (typeof track?.id !== "string" || !track.id.trim()) {
    throw new Error("Spotify returned a track without a usable ID.");
  }

  return {
    trackId: track.id,
    name: track.name ?? null,
    artists: normalizeArtists(track.artists),
    trackNumber: track.track_number ?? null,
    discNumber: track.disc_number ?? null,
    durationMs: track.duration_ms ?? null,
    spotifyUrl: track.external_urls?.spotify ?? null,
  };
}

async function getAlbumTracks(albumId, firstPage, totalTracks) {
  const tracks = [];
  let page = firstPage;

  while (true) {
    if (
      !Array.isArray(page?.items) ||
      page.offset !== tracks.length ||
      page.total !== totalTracks
    ) {
      throw new Error("Unexpected Spotify track page.");
    }

    for (const track of page.items) {
      tracks.push(normalizeTrack(track));
    }

    if (tracks.length > totalTracks) {
      throw new Error("Spotify returned more tracks than expected.");
    }

    if (page.next === null) {
      if (tracks.length !== totalTracks) {
        throw new Error("Spotify returned an incomplete tracklist.");
      }

      return tracks;
    }

    if (
      typeof page.next !== "string" ||
      !page.next.trim() ||
      page.items.length === 0 ||
      tracks.length === totalTracks
    ) {
      throw new Error("Inconsistent Spotify track pagination.");
    }

    page = await spotifyRequest(
      `/albums/${albumId}/tracks`,
      withOptionalMarket({
        limit: 50,
        offset: tracks.length,
      }),
    );
  }
}

async function getAlbumDetails(albumId) {
  let album;

  try {
    album = await spotifyRequest(`/albums/${albumId}`, withOptionalMarket());
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }

  if (
    album?.id !== albumId ||
    !Number.isSafeInteger(album.total_tracks) ||
    album.total_tracks < 0
  ) {
    throw new Error("Unexpected Spotify album response.");
  }

  const tracks = await getAlbumTracks(
    albumId,
    album.tracks,
    album.total_tracks,
  );

  return {
    ...normalizeAlbum(album),
    tracks,
  };
}

async function searchAlbums({ q, type, limit, offset }) {
  const result = await spotifyRequest(
    "/search",
    withOptionalMarket({
      q: type === "all" ? q : `${type}:${q}`,
      type: "album",
      limit,
      offset,
    }),
  );

  const albums = result?.albums?.items;
  if (!Array.isArray(albums)) {
    throw new Error("Unexpected Spotify search response.");
  }

  return albums
    .filter((album) => typeof album?.id === "string" && album.id.trim())
    .map(normalizeAlbum);
}

module.exports = { searchAlbums, getAlbumDetails };
