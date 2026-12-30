package com.musicjournal.app.data

data class User(
    val userId: String,
    val username: String,
    val displayName: String,
    val bio: String = "Music Journal listener",
) {
    val numericUserId: Int?
        get() = userId.toIntOrNull()?.takeIf { it > 0 }
}

data class Artist(
    val artistId: String,
    val name: String,
)

data class Track(
    val trackId: String,
    val name: String,
    val artists: List<Artist>,
    val trackNumber: Int?,
    val discNumber: Int,
    val durationMs: Int?,
    val spotifyUrl: String,
) {
    val artistName: String
        get() = artists.mapNotNull { it.name.takeIf(String::isNotBlank) }
            .joinToString(", ")
            .ifBlank { "Unknown Artist" }

    val formattedDuration: String
        get() {
            val ms = durationMs ?: return ""
            if (ms < 0) return ""
            val totalSeconds = ms / 1000
            val minutes = totalSeconds / 60
            val seconds = totalSeconds % 60
            return "$minutes:${seconds.toString().padStart(2, '0')}"
        }
}

data class Album(
    val albumId: String,
    val title: String,
    val artists: List<Artist>,
    val imageUrl: String,
    val releaseDate: String,
    val albumType: String,
    val totalTracks: Int?,
    val spotifyUrl: String,
    val tracks: List<Track> = emptyList(),
) {
    val artistName: String
        get() = artists.mapNotNull { it.name.takeIf(String::isNotBlank) }
            .joinToString(", ")
            .ifBlank { "Unknown Artist" }

    val releaseYear: String
        get() = releaseDate.take(4)
}

data class AlbumSearchResult(
    val albums: List<Album>,
    val limit: Int,
    val offset: Int,
)

data class Review(
    val reviewId: Int,
    val userId: Int,
    val displayName: String,
    val albumId: String,
    val rating: Int,
    val review: String,
    val createdAt: String,
    val updatedAt: String,
)

data class AlbumReviewsResponse(
    val reviews: List<Review>,
    val averageRating: Double?,
    val reviewCount: Int,
)

data class UserReviewsResponse(
    val reviews: List<Review>,
    val reviewCount: Int,
)

class ApiException(
    val statusCode: Int,
    val code: String?,
    override val message: String,
    val retryAfter: String? = null,
) : Exception(message)
