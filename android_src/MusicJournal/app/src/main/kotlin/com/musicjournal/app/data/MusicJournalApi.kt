package com.musicjournal.app.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.FormBody
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

object MusicJournalApi {
    // Android Studio Emulator maps host machine localhost/127.0.0.1 to 10.0.2.2
    const val DEFAULT_EMULATOR_API_URL = "http://10.0.2.2:3000/api"
    const val RAILWAY_API_URL = "https://musicjournal-production.up.railway.app/api"

    private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(12, TimeUnit.SECONDS)
        .writeTimeout(12, TimeUnit.SECONDS)
        .build()

    fun normalizeBaseUrl(raw: String): String {
        val trimmed = raw.trim().trimEnd('/')
        return trimmed.ifBlank { DEFAULT_EMULATOR_API_URL }
    }

    private fun parseError(statusCode: Int, bodyText: String, retryAfter: String?): ApiException {
        val json = runCatching { if (bodyText.isNotBlank()) JSONObject(bodyText) else null }.getOrNull()
        val code = json?.optString("code")?.takeIf { it.isNotBlank() }
        val message = json?.optString("message")?.takeIf { it.isNotBlank() }
            ?: json?.optString("error")?.takeIf { it.isNotBlank() }
            ?: "Request failed ($statusCode)"
        return ApiException(
            statusCode = statusCode,
            code = code,
            message = message,
            retryAfter = retryAfter,
        )
    }

    private suspend fun executeJson(request: Request): JSONObject = withContext(Dispatchers.IO) {
        try {
            client.newCall(request).execute().use { response ->
                val text = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    throw parseError(
                        statusCode = response.code,
                        bodyText = text,
                        retryAfter = if (response.code == 429) response.header("Retry-After") else null,
                    )
                }
                if (text.isBlank()) JSONObject() else JSONObject(text)
            }
        } catch (e: ApiException) {
            throw e
        } catch (e: IOException) {
            throw ApiException(
                statusCode = 0,
                code = "NETWORK_ERROR",
                message = e.message ?: "Unable to connect to server.",
            )
        }
    }

    suspend fun checkHealth(baseUrl: String): Boolean {
        val clean = normalizeBaseUrl(baseUrl)
        val request = Request.Builder()
            .url("$clean/health")
            .get()
            .build()
        val json = executeJson(request)
        return json.optString("status") == "ok"
    }

    suspend fun register(
        baseUrl: String,
        username: String,
        password: String,
        displayName: String,
    ): User {
        val clean = normalizeBaseUrl(baseUrl)
        val body = FormBody.Builder()
            .add("username", username.trim())
            .add("password", password)
            .add("displayName", displayName.trim())
            .build()
        val request = Request.Builder()
            .url("$clean/auth/register")
            .post(body)
            .build()
        val json = executeJson(request)
        return parseUser(json.optJSONObject("data"), username.trim())
    }

    suspend fun login(
        baseUrl: String,
        username: String,
        password: String,
    ): User {
        val clean = normalizeBaseUrl(baseUrl)
        val body = FormBody.Builder()
            .add("username", username.trim())
            .add("password", password)
            .build()
        val request = Request.Builder()
            .url("$clean/auth/login")
            .post(body)
            .build()
        val json = executeJson(request)
        return parseUser(json.optJSONObject("data"), username.trim())
    }

    suspend fun searchAlbums(
        baseUrl: String,
        query: String,
        type: String = "all",
        limit: Int = 10,
        offset: Int = 0,
    ): AlbumSearchResult {
        val clean = normalizeBaseUrl(baseUrl)
        val urlBuilder = "$clean/albums/search".toHttpUrlOrNull()?.newBuilder()
            ?: throw ApiException(0, "INVALID_URL", "Invalid server URL: $clean")
        val url = urlBuilder
            .addQueryParameter("q", query.trim())
            .addQueryParameter("type", type)
            .addQueryParameter("limit", limit.toString())
            .addQueryParameter("offset", offset.toString())
            .build()

        val request = Request.Builder()
            .url(url)
            .get()
            .build()
        val json = executeJson(request)
        val data = json.optJSONObject("data") ?: JSONObject()
        val albumsArray = data.optJSONArray("albums") ?: JSONArray()
        val albums = buildList {
            for (i in 0 until albumsArray.length()) {
                val obj = albumsArray.optJSONObject(i) ?: continue
                val album = parseAlbum(obj)
                if (album.albumId.isNotBlank()) add(album)
            }
        }
        return AlbumSearchResult(
            albums = albums,
            limit = data.optInt("limit", limit),
            offset = data.optInt("offset", offset),
        )
    }

    suspend fun getAlbumDetails(
        baseUrl: String,
        albumId: String,
    ): Album {
        val clean = normalizeBaseUrl(baseUrl)
        val url = "$clean/albums/$albumId"
        val request = Request.Builder()
            .url(url)
            .get()
            .build()
        val json = executeJson(request)
        val data = json.optJSONObject("data")
            ?: throw ApiException(502, "INVALID_RESPONSE", "Missing album details in server response.")
        return parseAlbum(data)
    }

    suspend fun getAlbumReviews(
        baseUrl: String,
        albumId: String,
    ): AlbumReviewsResponse {
        val clean = normalizeBaseUrl(baseUrl)
        val request = Request.Builder()
            .url("$clean/albums/$albumId/reviews")
            .get()
            .build()
        val json = executeJson(request)
        val data = json.optJSONObject("data") ?: JSONObject()
        val reviews = parseReviews(data.optJSONArray("reviews"))
        val avg = if (data.has("averageRating") && !data.isNull("averageRating")) {
            data.optDouble("averageRating").takeIf { !it.isNaN() }
        } else {
            null
        }
        return AlbumReviewsResponse(
            reviews = reviews,
            averageRating = avg,
            reviewCount = data.optInt("reviewCount", reviews.size),
        )
    }

    suspend fun getUserReviews(
        baseUrl: String,
        userId: Int,
    ): UserReviewsResponse {
        val clean = normalizeBaseUrl(baseUrl)
        val request = Request.Builder()
            .url("$clean/users/$userId/reviews")
            .get()
            .build()
        val json = executeJson(request)
        val data = json.optJSONObject("data") ?: JSONObject()
        val reviews = parseReviews(data.optJSONArray("reviews"))
        return UserReviewsResponse(
            reviews = reviews,
            reviewCount = data.optInt("reviewCount", reviews.size),
        )
    }

    suspend fun createReview(
        baseUrl: String,
        albumId: String,
        userId: Int,
        rating: Int,
        review: String,
    ): Review {
        val clean = normalizeBaseUrl(baseUrl)
        val payload = JSONObject()
            .put("userId", userId)
            .put("rating", rating)
            .put("review", review.trim())
            .toString()
        val request = Request.Builder()
            .url("$clean/albums/$albumId/reviews")
            .post(payload.toRequestBody(JSON_MEDIA_TYPE))
            .build()
        val json = executeJson(request)
        return parseReview(json.optJSONObject("data") ?: JSONObject())
    }

    suspend fun updateReview(
        baseUrl: String,
        reviewId: Int,
        userId: Int,
        rating: Int,
        review: String,
    ): Review {
        val clean = normalizeBaseUrl(baseUrl)
        val payload = JSONObject()
            .put("userId", userId)
            .put("rating", rating)
            .put("review", review.trim())
            .toString()
        val request = Request.Builder()
            .url("$clean/reviews/$reviewId")
            .put(payload.toRequestBody(JSON_MEDIA_TYPE))
            .build()
        val json = executeJson(request)
        return parseReview(json.optJSONObject("data") ?: JSONObject())
    }

    suspend fun deleteReview(
        baseUrl: String,
        reviewId: Int,
        userId: Int,
    ) {
        val clean = normalizeBaseUrl(baseUrl)
        val urlBuilder = "$clean/reviews/$reviewId".toHttpUrlOrNull()?.newBuilder()
            ?: throw ApiException(0, "INVALID_URL", "Invalid server URL: $clean")
        val url = urlBuilder
            .addQueryParameter("userId", userId.toString())
            .build()
        val request = Request.Builder()
            .url(url)
            .delete()
            .build()
        executeJson(request)
    }

    private fun parseUser(data: JSONObject?, fallbackUsername: String): User {
        val id = data?.opt("userId")?.toString()?.takeIf { it.isNotBlank() && it != "null" }
            ?: data?.opt("id")?.toString()?.takeIf { it.isNotBlank() && it != "null" }
            ?: ""
        val username = data?.optString("username")?.takeIf { it.isNotBlank() } ?: fallbackUsername
        val displayName = data?.optString("displayName")?.takeIf { it.isNotBlank() } ?: username
        return User(
            userId = id,
            username = username,
            displayName = displayName,
        )
    }

    private fun parseArtists(array: JSONArray?): List<Artist> {
        if (array == null) return emptyList()
        return buildList {
            for (i in 0 until array.length()) {
                val a = array.optJSONObject(i) ?: continue
                add(
                    Artist(
                        artistId = a.optString("artistId").takeUnless { it == "null" }.orEmpty(),
                        name = a.optString("name").takeUnless { it == "null" }.orEmpty(),
                    ),
                )
            }
        }
    }

    private fun parseTracks(array: JSONArray?): List<Track> {
        if (array == null) return emptyList()
        return buildList {
            for (i in 0 until array.length()) {
                val t = array.optJSONObject(i) ?: continue
                add(
                    Track(
                        trackId = t.optString("trackId").takeUnless { it == "null" }.orEmpty(),
                        name = t.optString("name").takeIf { it.isNotBlank() && it != "null" } ?: "Untitled Track",
                        artists = parseArtists(t.optJSONArray("artists")),
                        trackNumber = if (t.has("trackNumber") && !t.isNull("trackNumber")) t.optInt("trackNumber") else null,
                        discNumber = t.optInt("discNumber", 1),
                        durationMs = if (t.has("durationMs") && !t.isNull("durationMs")) t.optInt("durationMs") else null,
                        spotifyUrl = t.optString("spotifyUrl").takeUnless { it == "null" }.orEmpty(),
                    ),
                )
            }
        }
    }

    private fun parseAlbum(obj: JSONObject): Album {
        return Album(
            albumId = obj.optString("albumId").takeUnless { it == "null" }.orEmpty(),
            title = obj.optString("name").takeIf { it.isNotBlank() && it != "null" } ?: "Untitled Album",
            artists = parseArtists(obj.optJSONArray("artists")),
            imageUrl = obj.optString("imageUrl").takeUnless { it == "null" }.orEmpty(),
            releaseDate = obj.optString("releaseDate").takeUnless { it == "null" }.orEmpty(),
            albumType = obj.optString("albumType").takeIf { it.isNotBlank() && it != "null" } ?: "album",
            totalTracks = if (obj.has("totalTracks") && !obj.isNull("totalTracks")) obj.optInt("totalTracks") else null,
            spotifyUrl = obj.optString("spotifyUrl").takeUnless { it == "null" }.orEmpty(),
            tracks = parseTracks(obj.optJSONArray("tracks")),
        )
    }

    private fun parseReview(obj: JSONObject): Review {
        return Review(
            reviewId = obj.optInt("reviewId", 0),
            userId = obj.optInt("userId", 0),
            displayName = obj.optString("displayName").takeUnless { it == "null" }.orEmpty(),
            albumId = obj.optString("albumId").takeUnless { it == "null" }.orEmpty(),
            rating = obj.optInt("rating", 0),
            review = obj.optString("review").takeUnless { it == "null" }.orEmpty(),
            createdAt = obj.optString("createdAt").takeUnless { it == "null" }.orEmpty(),
            updatedAt = obj.optString("updatedAt").takeUnless { it == "null" }.orEmpty(),
        )
    }

    private fun parseReviews(array: JSONArray?): List<Review> {
        if (array == null) return emptyList()
        return buildList {
            for (i in 0 until array.length()) {
                val obj = array.optJSONObject(i) ?: continue
                add(parseReview(obj))
            }
        }
    }
}
