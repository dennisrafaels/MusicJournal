const { spotifyRequest } = require('../src/integrations/spotify.client');

async function checkSpotify() {
  const market = process.env.SPOTIFY_MARKET?.trim();
  const result = await spotifyRequest('/search', {
    q: 'Daft Punk',
    type: 'album',
    ...(market ? { market } : {}),
    limit: 1,
  });

  if (!Array.isArray(result?.albums?.items)) {
    throw new Error('Unexpected Spotify album search response.');
  }

  console.log(`Spotify album search verified. Albums returned: ${result.albums.items.length}`);
}

checkSpotify().catch((error) => {
  console.error('Spotify check failed:', error.message);
  process.exitCode = 1;
});
