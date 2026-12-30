package com.musicjournal.app.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import com.musicjournal.app.data.Album
import com.musicjournal.app.data.ApiException
import com.musicjournal.app.data.LocalStore
import com.musicjournal.app.data.MusicJournalApi
import com.musicjournal.app.data.Review
import com.musicjournal.app.data.User
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class ApiStatus { Checking, Online, Offline }

data class MusicJournalUiState(
    val apiBaseUrl: String = MusicJournalApi.DEFAULT_EMULATOR_API_URL,
    val apiStatus: ApiStatus = ApiStatus.Checking,
    val user: User? = null,
    val authLoading: Boolean = false,
    val authError: String? = null,
    val searchQuery: String = "",
    val searchType: String = "all",
    val selectedGenre: String = "All",
    val searchOffset: Int = 0,
    val searchLoading: Boolean = false,
    val searchError: String? = null,
    val searchResults: List<Album> = emptyList(),
    val hasSearched: Boolean = false,
    val featuredLoading: Boolean = true,
    val featuredError: String? = null,
    val featuredAlbums: List<Album> = emptyList(),
    val albumCache: Map<String, Album> = emptyMap(),
    val favoriteAlbumIds: Set<String> = emptySet(),
    // Album detail + tracks
    val selectedAlbumId: String? = null,
    val selectedAlbumDetails: Album? = null,
    val selectedAlbumLoading: Boolean = false,
    val selectedAlbumError: String? = null,
    // Server-synced album reviews
    val albumReviews: List<Review> = emptyList(),
    val albumAverageRating: Double? = null,
    val albumReviewCount: Int = 0,
    val albumReviewsLoading: Boolean = false,
    val albumReviewsError: String? = null,
    // Server-synced user reviews
    val userReviews: List<Review> = emptyList(),
    val userReviewsLoading: Boolean = false,
    val userReviewsError: String? = null,
    // Review mutation status
    val reviewSubmitting: Boolean = false,
    val reviewFeedback: String? = null,
    val reviewFeedbackIsError: Boolean = false,
)

class MusicJournalViewModel(application: Application) : AndroidViewModel(application) {
    private val store = LocalStore(application)

    private val _uiState = MutableStateFlow(
        MusicJournalUiState(
            apiBaseUrl = store.getApiBaseUrl(),
            user = store.getUser(),
            albumCache = store.getAlbumCache(),
            favoriteAlbumIds = store.getFavoriteAlbumIds(),
        ),
    )
    val uiState: StateFlow<MusicJournalUiState> = _uiState.asStateFlow()

    init {
        store.clearLegacyReviews()
        refreshHealth()
        loadFeaturedAlbums()
        if (_uiState.value.user?.numericUserId != null) {
            loadUserReviews()
        }
    }

    fun refreshHealth() {
        val url = _uiState.value.apiBaseUrl
        _uiState.update { it.copy(apiStatus = ApiStatus.Checking) }
        viewModelScope.launch {
            val online = runCatching { MusicJournalApi.checkHealth(url) }.getOrDefault(false)
            _uiState.update { it.copy(apiStatus = if (online) ApiStatus.Online else ApiStatus.Offline) }
        }
    }

    fun updateServerUrl(rawUrl: String) {
        val clean = MusicJournalApi.normalizeBaseUrl(rawUrl)
        store.saveApiBaseUrl(clean)
        _uiState.update { it.copy(apiBaseUrl = clean) }
        refreshHealth()
        loadFeaturedAlbums()
        if (_uiState.value.user?.numericUserId != null) {
            loadUserReviews()
        }
        if (_uiState.value.searchQuery.isNotBlank()) {
            submitSearch(offset = 0)
        }
        _uiState.value.selectedAlbumId?.let { openAlbum(it) }
    }

    fun loadFeaturedAlbums() {
        val url = _uiState.value.apiBaseUrl
        _uiState.update { it.copy(featuredLoading = true, featuredError = null) }
        viewModelScope.launch {
            try {
                val res = MusicJournalApi.searchAlbums(
                    baseUrl = url,
                    query = FEATURED_QUERY,
                    type = "all",
                    limit = PAGE_LIMIT,
                    offset = 0,
                )
                cacheAlbums(res.albums)
                _uiState.update {
                    it.copy(
                        featuredAlbums = res.albums,
                        featuredLoading = false,
                        featuredError = null,
                    )
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        featuredLoading = false,
                        featuredError = formatApiError(e, url),
                    )
                }
            }
        }
    }

    fun onSearchQueryChange(query: String) {
        _uiState.update {
            if (query.isBlank() && it.selectedGenre == "All") {
                it.copy(
                    searchQuery = query,
                    searchOffset = 0,
                    searchResults = emptyList(),
                    searchError = null,
                    hasSearched = false,
                )
            } else if (query.isNotBlank() && it.selectedGenre != "All") {
                it.copy(searchQuery = query, selectedGenre = "All", searchOffset = 0)
            } else {
                it.copy(searchQuery = query)
            }
        }
    }

    fun onSearchTypeChange(type: String) {
        _uiState.update { it.copy(searchType = type, searchOffset = 0) }
        val state = _uiState.value
        if (state.searchQuery.isNotBlank() || state.selectedGenre != "All") {
            submitSearch(offset = 0)
        }
    }

    fun onGenreChange(genre: String) {
        _uiState.update {
            it.copy(
                selectedGenre = genre,
                searchQuery = if (genre != "All") "" else it.searchQuery,
                searchOffset = 0,
            )
        }
        if (genre == "All") {
            _uiState.update {
                it.copy(
                    searchResults = emptyList(),
                    searchError = null,
                    hasSearched = false,
                )
            }
        } else {
            submitSearch(offset = 0)
        }
    }

    fun submitSearch(offset: Int = 0) {
        val state = _uiState.value
        val trimmed = state.searchQuery.trim()
        val hasGenre = state.selectedGenre != "All" && trimmed.isBlank()
        if (trimmed.isBlank() && !hasGenre) {
            _uiState.update {
                it.copy(
                    searchResults = emptyList(),
                    searchError = null,
                    searchOffset = 0,
                    hasSearched = false,
                )
            }
            return
        }

        if (hasGenre) {
            val roster = GENRE_ARTISTS[state.selectedGenre].orEmpty()
            val pageIndex = (offset / PAGE_LIMIT).coerceAtLeast(0)
            val start = pageIndex * ARTISTS_PER_BATCH
            val slice = roster.drop(start).take(ARTISTS_PER_BATCH)
            if (slice.isEmpty()) return

            _uiState.update {
                it.copy(
                    searchLoading = true,
                    searchError = null,
                    searchOffset = pageIndex * PAGE_LIMIT,
                    hasSearched = true,
                )
            }
            viewModelScope.launch {
                try {
                    val lists = coroutineScope {
                        slice.map { artistName ->
                            async {
                                runCatching {
                                    MusicJournalApi.searchAlbums(
                                        baseUrl = state.apiBaseUrl,
                                        query = artistName,
                                        type = "artist",
                                        limit = ALBUMS_PER_ARTIST,
                                        offset = 0,
                                    ).albums
                                }.getOrNull()
                            }
                        }.awaitAll().filterNotNull()
                    }
                    if (lists.isEmpty()) {
                        throw ApiException(0, "GENRE_LOAD_ERROR", "Unable to load ${state.selectedGenre} albums.")
                    }
                    val merged = interleaveUniqueAlbums(lists)
                    cacheAlbums(merged)
                    _uiState.update {
                        it.copy(
                            searchResults = merged,
                            searchLoading = false,
                            searchError = null,
                        )
                    }
                } catch (e: Exception) {
                    _uiState.update {
                        it.copy(
                            searchLoading = false,
                            searchResults = emptyList(),
                            searchError = formatApiError(e, state.apiBaseUrl),
                        )
                    }
                }
            }
            return
        }

        val clampedOffset = offset.coerceIn(0, MAX_OFFSET)
        _uiState.update {
            it.copy(
                searchLoading = true,
                searchError = null,
                searchOffset = clampedOffset,
                hasSearched = true,
            )
        }
        viewModelScope.launch {
            try {
                val res = MusicJournalApi.searchAlbums(
                    baseUrl = state.apiBaseUrl,
                    query = trimmed,
                    type = state.searchType,
                    limit = PAGE_LIMIT,
                    offset = clampedOffset,
                )
                cacheAlbums(res.albums)
                _uiState.update {
                    it.copy(
                        searchResults = res.albums,
                        searchLoading = false,
                        searchError = null,
                    )
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        searchLoading = false,
                        searchResults = emptyList(),
                        searchError = formatApiError(e, state.apiBaseUrl),
                    )
                }
            }
        }
    }

    fun openAlbum(albumId: String) {
        val url = _uiState.value.apiBaseUrl
        val cached = getAlbumById(albumId)
        _uiState.update {
            it.copy(
                selectedAlbumId = albumId,
                selectedAlbumDetails = cached,
                selectedAlbumLoading = true,
                selectedAlbumError = null,
                albumReviews = emptyList(),
                albumAverageRating = null,
                albumReviewCount = 0,
                albumReviewsLoading = true,
                albumReviewsError = null,
                reviewFeedback = null,
                reviewFeedbackIsError = false,
            )
        }

        viewModelScope.launch {
            try {
                val details = MusicJournalApi.getAlbumDetails(url, albumId)
                cacheAlbums(listOf(details))
                _uiState.update { state ->
                    if (state.selectedAlbumId == albumId) {
                        state.copy(
                            selectedAlbumDetails = details,
                            selectedAlbumLoading = false,
                            selectedAlbumError = null,
                        )
                    } else {
                        state
                    }
                }
            } catch (e: Exception) {
                _uiState.update { state ->
                    if (state.selectedAlbumId == albumId) {
                        state.copy(
                            selectedAlbumLoading = false,
                            selectedAlbumError = formatApiError(e, url),
                        )
                    } else {
                        state
                    }
                }
            }
        }

        loadAlbumReviews(albumId)
    }

    fun closeAlbum() {
        _uiState.update {
            it.copy(
                selectedAlbumId = null,
                selectedAlbumDetails = null,
                selectedAlbumError = null,
                albumReviewsError = null,
                reviewFeedback = null,
            )
        }
    }

    fun loadAlbumReviews(albumId: String) {
        val url = _uiState.value.apiBaseUrl
        _uiState.update { it.copy(albumReviewsLoading = true, albumReviewsError = null) }
        viewModelScope.launch {
            try {
                val res = MusicJournalApi.getAlbumReviews(url, albumId)
                _uiState.update { state ->
                    if (state.selectedAlbumId == albumId) {
                        state.copy(
                            albumReviews = res.reviews,
                            albumAverageRating = res.averageRating,
                            albumReviewCount = res.reviewCount,
                            albumReviewsLoading = false,
                            albumReviewsError = null,
                        )
                    } else {
                        state
                    }
                }
            } catch (e: Exception) {
                _uiState.update { state ->
                    if (state.selectedAlbumId == albumId) {
                        state.copy(
                            albumReviewsLoading = false,
                            albumReviewsError = formatApiError(e, url),
                        )
                    } else {
                        state
                    }
                }
            }
        }
    }

    fun loadUserReviews() {
        val state = _uiState.value
        val numericId = state.user?.numericUserId ?: run {
            _uiState.update { it.copy(userReviews = emptyList(), userReviewsError = null) }
            return
        }
        val url = state.apiBaseUrl
        _uiState.update { it.copy(userReviewsLoading = true, userReviewsError = null) }
        viewModelScope.launch {
            try {
                val res = MusicJournalApi.getUserReviews(url, numericId)
                _uiState.update {
                    it.copy(
                        userReviews = res.reviews,
                        userReviewsLoading = false,
                        userReviewsError = null,
                    )
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        userReviewsLoading = false,
                        userReviewsError = formatApiError(e, url),
                    )
                }
            }
        }
    }

    fun submitOrUpdateReview(albumId: String, rating: Int, reviewText: String) {
        val state = _uiState.value
        val numericUserId = state.user?.numericUserId
        if (numericUserId == null) {
            _uiState.update {
                it.copy(
                    reviewFeedback = "Please log in on Profile to write a review.",
                    reviewFeedbackIsError = true,
                )
            }
            return
        }
        val clean = reviewText.trim()
        if (clean.isBlank()) {
            _uiState.update {
                it.copy(
                    reviewFeedback = "Please write a short review first.",
                    reviewFeedbackIsError = true,
                )
            }
            return
        }

        val existing = state.albumReviews.find { it.userId == numericUserId }
        val url = state.apiBaseUrl
        _uiState.update {
            it.copy(reviewSubmitting = true, reviewFeedback = null, reviewFeedbackIsError = false)
        }
        viewModelScope.launch {
            try {
                if (existing != null) {
                    MusicJournalApi.updateReview(
                        baseUrl = url,
                        reviewId = existing.reviewId,
                        userId = numericUserId,
                        rating = rating.coerceIn(1, 5),
                        review = clean,
                    )
                } else {
                    MusicJournalApi.createReview(
                        baseUrl = url,
                        albumId = albumId,
                        userId = numericUserId,
                        rating = rating.coerceIn(1, 5),
                        review = clean,
                    )
                }
                _uiState.update {
                    it.copy(
                        reviewSubmitting = false,
                        reviewFeedback = if (existing != null) "Review updated!" else "Review posted!",
                        reviewFeedbackIsError = false,
                    )
                }
                loadAlbumReviews(albumId)
                loadUserReviews()
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        reviewSubmitting = false,
                        reviewFeedback = formatApiError(e, url),
                        reviewFeedbackIsError = true,
                    )
                }
            }
        }
    }

    fun deleteReview(reviewId: Int, albumId: String? = null) {
        val state = _uiState.value
        val numericUserId = state.user?.numericUserId ?: return
        val url = state.apiBaseUrl
        _uiState.update {
            it.copy(reviewSubmitting = true, reviewFeedback = null, reviewFeedbackIsError = false)
        }
        viewModelScope.launch {
            try {
                MusicJournalApi.deleteReview(url, reviewId, numericUserId)
                _uiState.update {
                    it.copy(
                        reviewSubmitting = false,
                        reviewFeedback = "Review deleted.",
                        reviewFeedbackIsError = false,
                    )
                }
                loadUserReviews()
                val targetAlbumId = albumId ?: state.selectedAlbumId
                if (targetAlbumId != null && targetAlbumId == _uiState.value.selectedAlbumId) {
                    loadAlbumReviews(targetAlbumId)
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        reviewSubmitting = false,
                        reviewFeedback = formatApiError(e, url),
                        reviewFeedbackIsError = true,
                    )
                }
            }
        }
    }

    fun clearAuthError() {
        _uiState.update { it.copy(authError = null) }
    }

    fun login(username: String, password: String) {
        val url = _uiState.value.apiBaseUrl
        _uiState.update { it.copy(authLoading = true, authError = null) }
        viewModelScope.launch {
            try {
                val user = MusicJournalApi.login(url, username, password)
                store.saveUser(user)
                _uiState.update { it.copy(user = user, authLoading = false, authError = null) }
                loadUserReviews()
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(authLoading = false, authError = formatApiError(e, url))
                }
            }
        }
    }

    fun register(username: String, displayName: String, password: String) {
        val url = _uiState.value.apiBaseUrl
        _uiState.update { it.copy(authLoading = true, authError = null) }
        viewModelScope.launch {
            try {
                val user = MusicJournalApi.register(url, username, password, displayName)
                store.saveUser(user)
                _uiState.update { it.copy(user = user, authLoading = false, authError = null) }
                loadUserReviews()
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(authLoading = false, authError = formatApiError(e, url))
                }
            }
        }
    }

    fun logout() {
        store.saveUser(null)
        _uiState.update { it.copy(user = null, userReviews = emptyList(), authError = null) }
    }

    fun toggleFavorite(album: Album) {
        cacheAlbums(listOf(album))
        val current = _uiState.value.favoriteAlbumIds
        val next = if (album.albumId in current) current - album.albumId else current + album.albumId
        store.saveFavoriteAlbumIds(next)
        _uiState.update { it.copy(favoriteAlbumIds = next) }
    }

    fun getAlbumById(albumId: String): Album? {
        val state = _uiState.value
        return state.selectedAlbumDetails?.takeIf { it.albumId == albumId }
            ?: state.albumCache[albumId]
            ?: state.featuredAlbums.find { it.albumId == albumId }
            ?: state.searchResults.find { it.albumId == albumId }
    }

    private fun cacheAlbums(list: List<Album>) {
        if (list.isEmpty()) return
        val next = _uiState.value.albumCache.toMutableMap()
        for (album in list) {
            if (album.albumId.isNotBlank()) {
                val existing = next[album.albumId]
                next[album.albumId] = if (existing != null && album.tracks.isEmpty()) {
                    album.copy(tracks = existing.tracks)
                } else {
                    album
                }
            }
        }
        store.saveAlbumCache(next)
        _uiState.update { it.copy(albumCache = next) }
    }

    private fun formatApiError(e: Exception, baseUrl: String): String {
        if (e is ApiException) {
            if (e.statusCode == 429) {
                val wait = e.retryAfter?.let { " Try again in ${it}s." } ?: " Please wait and retry."
                return "Spotify rate limit reached.$wait"
            }
            if (e.code == "NETWORK_ERROR") {
                return "Cannot reach $baseUrl. Check that your server is running (emulator uses http://10.0.2.2:3000/api)."
            }
            return e.message
        }
        return e.message ?: "Unexpected error."
    }

    private fun interleaveUniqueAlbums(lists: List<List<Album>>): List<Album> {
        val seen = linkedSetOf<String>()
        val out = mutableListOf<Album>()
        val maxLen = lists.maxOfOrNull { it.size } ?: 0
        for (i in 0 until maxLen) {
            for (list in lists) {
                val album = list.getOrNull(i) ?: continue
                if (album.albumId.isNotBlank() && seen.add(album.albumId)) {
                    out.add(album)
                }
            }
        }
        return out
    }

    companion object {
        const val PAGE_LIMIT = 10
        const val MAX_OFFSET = 1000 - PAGE_LIMIT
        const val ARTISTS_PER_BATCH = 3
        private const val ALBUMS_PER_ARTIST = 4
        private val FEATURED_QUERY: String
            get() = "year:${java.time.Year.now().value}"

        val GENRE_ARTISTS: Map<String, List<String>> = linkedMapOf(
            "Pop" to listOf("Taylor Swift", "Sabrina Carpenter", "Billie Eilish", "Dua Lipa", "Olivia Rodrigo", "Ariana Grande", "The Weeknd", "Charli XCX", "Bruno Mars", "Chappell Roan", "Harry Styles", "Gracie Abrams"),
            "Hip-Hop" to listOf("Kendrick Lamar", "Travis Scott", "Tyler, The Creator", "Drake", "J. Cole", "Future", "Kanye West", "Metro Boomin", "21 Savage", "A\$AP Rocky", "Playboi Carti", "Denzel Curry"),
            "R&B" to listOf("Frank Ocean", "SZA", "Daniel Caesar", "Brent Faiyaz", "Summer Walker", "H.E.R.", "Steve Lacy", "Snoh Aalegra", "Giveon", "Kali Uchis", "Leon Thomas", "Jhené Aiko"),
            "Rock" to listOf("Radiohead", "Linkin Park", "Foo Fighters", "Green Day", "Fleetwood Mac", "Queen", "Red Hot Chili Peppers", "Oasis", "Muse", "My Chemical Romance", "Paramore", "The Killers"),
            "Alternative" to listOf("Arctic Monkeys", "Tame Impala", "The Strokes", "Gorillaz", "Lana Del Rey", "The 1975", "Twenty One Pilots", "Cigarettes After Sex", "Deftones", "Cage The Elephant", "Wallows", "The Neighbourhood"),
            "Indie" to listOf("Clairo", "Beabadoobee", "Mac DeMarco", "Phoebe Bridgers", "Mitski", "Men I Trust", "Faye Webster", "Boygenius", "Dominic Fike", "Rex Orange County", "TV Girl", "Still Woozy"),
            "Electronic" to listOf("Daft Punk", "Fred again..", "Disclosure", "KAYTRANADA", "Calvin Harris", "Flume", "Skrillex", "RÜFÜS DU SOL", "Jamie xx", "ODESZA", "Porter Robinson", "Justice"),
            "Jazz" to listOf("Laufey", "Robert Glasper", "Kamasi Washington", "Bill Evans", "Miles Davis", "John Coltrane", "Chet Baker", "Norah Jones", "Yussef Dayes", "Herbie Hancock", "Dominique Fils-Aimé", "BadBadNotGood"),
            "K-Pop" to listOf("BTS", "NewJeans", "BLACKPINK", "aespa", "LE SSERAFIM", "SEVENTEEN", "Stray Kids", "IVE", "TAEYEON", "IU", "EXO", "TWICE"),
            "J-Pop" to listOf("YOASOBI", "Fujii Kaze", "Kenshi Yonezu", "Ado", "Vaundy", "Mrs. GREEN APPLE", "King Gnu", "Hikaru Utada", "Aimer", "Official HIGE DANdism", "Creepy Nuts", "LiSA"),
            "Country" to listOf("Zach Bryan", "Morgan Wallen", "Kacey Musgraves", "Chris Stapleton", "Noah Kahan", "Luke Combs", "Shaboozey", "Jelly Roll", "Sturgill Simpson", "Beyoncé", "Dolly Parton", "Johnny Cash"),
            "Latin" to listOf("Bad Bunny", "Karol G", "Peso Pluma", "Feid", "Rauw Alejandro", "ROSALÍA", "J Balvin", "Shakira", "Daddy Yankee", "Kali Uchis", "Natanael Cano", "Fuerza Regida"),
            "Classical" to listOf("Ludovico Einaudi", "Max Richter", "Yo-Yo Ma", "Lang Lang", "Ólafur Arnalds", "Nils Frahm", "Yiruma", "Joe Hisaishi", "Ryuichi Sakamoto", "Frédéric Chopin", "Claude Debussy", "Philip Glass"),
            "Soul" to listOf("Silk Sonic", "Anderson .Paak", "Leon Bridges", "Stevie Wonder", "Marvin Gaye", "Erykah Badu", "D'Angelo", "Thundercat", "Amy Winehouse", "Khruangbin", "Black Pumas", "Jorja Smith"),
            "Metal" to listOf("Metallica", "System Of A Down", "Bring Me The Horizon", "Sleep Token", "Slipknot", "Tool", "Avenged Sevenfold", "Iron Maiden", "Black Sabbath", "Spiritbox", "Gojira", "Megadeth"),
            "Soundtrack" to listOf("Hans Zimmer", "Ludwig Göransson", "John Williams", "RADWIMPS", "Joe Hisaishi", "Trent Reznor", "Ramin Djawadi", "Howard Shore", "Ennio Morricone", "Justin Hurwitz", "Thomas Newman", "Alexandre Desplat"),
        )
    }
}
