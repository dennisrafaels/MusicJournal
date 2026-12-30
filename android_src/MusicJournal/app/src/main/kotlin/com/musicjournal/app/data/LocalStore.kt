package com.musicjournal.app.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class LocalStore(context: Context) {
    private val prefs = context.getSharedPreferences("music_journal_prefs", Context.MODE_PRIVATE)

    fun getApiBaseUrl(): String =
        prefs.getString(KEY_API_BASE_URL, MusicJournalApi.DEFAULT_EMULATOR_API_URL)
            ?.takeIf { it.isNotBlank() }
            ?: MusicJournalApi.DEFAULT_EMULATOR_API_URL

    fun saveApiBaseUrl(url: String) {
        prefs.edit().putString(KEY_API_BASE_URL, MusicJournalApi.normalizeBaseUrl(url)).apply()
    }

    fun getUser(): User? {
        val raw = prefs.getString(KEY_USER, null) ?: return null
        return runCatching {
            val obj = JSONObject(raw)
            User(
                userId = obj.getString("userId"),
                username = obj.getString("username"),
                displayName = obj.getString("displayName"),
                bio = obj.optString("bio", "Music Journal listener"),
            )
        }.getOrNull()
    }

    fun saveUser(user: User?) {
        if (user == null) {
            prefs.edit().remove(KEY_USER).apply()
            return
        }
        val obj = JSONObject()
            .put("userId", user.userId)
            .put("username", user.username)
            .put("displayName", user.displayName)
            .put("bio", user.bio)
        prefs.edit().putString(KEY_USER, obj.toString()).apply()
    }

    fun getFavoriteAlbumIds(): Set<String> =
        prefs.getStringSet(KEY_FAVORITE_IDS, emptySet())?.toSet() ?: emptySet()

    fun saveFavoriteAlbumIds(ids: Set<String>) {
        prefs.edit().putStringSet(KEY_FAVORITE_IDS, ids).apply()
    }

    fun getAlbumCache(): Map<String, Album> {
        val raw = prefs.getString(KEY_ALBUM_CACHE, null) ?: return emptyMap()
        return runCatching {
            val obj = JSONObject(raw)
            val map = linkedMapOf<String, Album>()
            val keys = obj.keys()
            while (keys.hasNext()) {
                val id = keys.next()
                val item = obj.optJSONObject(id) ?: continue
                val artistsArr = item.optJSONArray("artists") ?: JSONArray()
                val artists = buildList {
                    for (i in 0 until artistsArr.length()) {
                        val a = artistsArr.optJSONObject(i) ?: continue
                        add(Artist(a.optString("artistId"), a.optString("name")))
                    }
                }
                map[id] = Album(
                    albumId = item.optString("albumId", id),
                    title = item.optString("title", "Untitled Album"),
                    artists = artists,
                    imageUrl = item.optString("imageUrl"),
                    releaseDate = item.optString("releaseDate"),
                    albumType = item.optString("albumType", "album"),
                    totalTracks = if (item.has("totalTracks") && !item.isNull("totalTracks")) item.optInt("totalTracks") else null,
                    spotifyUrl = item.optString("spotifyUrl"),
                )
            }
            map
        }.getOrDefault(emptyMap())
    }

    fun saveAlbumCache(cache: Map<String, Album>) {
        val root = JSONObject()
        for ((id, album) in cache) {
            val artistsArr = JSONArray()
            for (artist in album.artists) {
                artistsArr.put(
                    JSONObject()
                        .put("artistId", artist.artistId)
                        .put("name", artist.name),
                )
            }
            root.put(
                id,
                JSONObject()
                    .put("albumId", album.albumId)
                    .put("title", album.title)
                    .put("artists", artistsArr)
                    .put("imageUrl", album.imageUrl)
                    .put("releaseDate", album.releaseDate)
                    .put("albumType", album.albumType)
                    .put("totalTracks", album.totalTracks ?: JSONObject.NULL)
                    .put("spotifyUrl", album.spotifyUrl),
            )
        }
        prefs.edit().putString(KEY_ALBUM_CACHE, root.toString()).apply()
    }

    fun clearLegacyReviews() {
        prefs.edit().remove(KEY_REVIEWS).apply()
    }

    companion object {
        private const val KEY_API_BASE_URL = "api_base_url"
        private const val KEY_USER = "user"
        private const val KEY_FAVORITE_IDS = "favorite_album_ids"
        private const val KEY_ALBUM_CACHE = "album_cache"
        private const val KEY_REVIEWS = "reviews"
    }
}
