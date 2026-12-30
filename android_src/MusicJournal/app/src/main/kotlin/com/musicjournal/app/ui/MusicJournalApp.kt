package com.musicjournal.app.ui

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.LibraryBooks
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Album
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.musicjournal.app.data.Album
import com.musicjournal.app.data.MusicJournalApi
import com.musicjournal.app.data.Review
import com.musicjournal.app.data.Track
import com.musicjournal.app.ui.theme.BorderHairline
import com.musicjournal.app.ui.theme.BrandViolet
import com.musicjournal.app.ui.theme.CardSurface
import com.musicjournal.app.ui.theme.InkMuted
import com.musicjournal.app.ui.theme.OfflineRed
import com.musicjournal.app.ui.theme.OnlineGreen
import com.musicjournal.app.ui.theme.SoftSurface
import com.musicjournal.app.ui.theme.StarAmber
import com.musicjournal.app.ui.theme.WarmBackground
import com.musicjournal.app.viewmodel.MusicJournalUiState
import com.musicjournal.app.viewmodel.MusicJournalViewModel
import java.util.Locale

private enum class AppTab(val label: String) {
    Explore("Explore"),
    Journal("Journal"),
    Profile("Profile"),
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MusicJournalApp(viewModel: MusicJournalViewModel) {
    val state by viewModel.uiState.collectAsState()
    var currentTab by remember { mutableStateOf(AppTab.Explore) }
    var showServerDialog by remember { mutableStateOf(false) }

    val selectedAlbumId = state.selectedAlbumId
    val selectedAlbum = selectedAlbumId?.let { state.selectedAlbumDetails ?: viewModel.getAlbumById(it) }

    if (selectedAlbumId != null) {
        BackHandler { viewModel.closeAlbum() }
    }

    Scaffold(
        containerColor = WarmBackground,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(containerColor = CardSurface),
                navigationIcon = {
                    if (selectedAlbumId != null) {
                        IconButton(onClick = { viewModel.closeAlbum() }) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                        }
                    }
                },
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (selectedAlbumId == null) {
                            Icon(
                                imageVector = Icons.Filled.Album,
                                contentDescription = null,
                                tint = BrandViolet,
                                modifier = Modifier.size(22.dp),
                            )
                            Spacer(Modifier.width(8.dp))
                        }
                        Text(
                            text = if (selectedAlbumId != null) "Album Detail" else "Music Journal",
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.titleMedium,
                        )
                    }
                },
                actions = {
                    IconButton(onClick = { showServerDialog = true }) {
                        Icon(Icons.Filled.Settings, contentDescription = "Server settings")
                    }
                },
            )
        },
        bottomBar = {
            if (selectedAlbumId == null) {
                NavigationBar(containerColor = CardSurface) {
                    AppTab.entries.forEach { tab ->
                        val icon = when (tab) {
                            AppTab.Explore -> Icons.Filled.Explore
                            AppTab.Journal -> Icons.AutoMirrored.Filled.LibraryBooks
                            AppTab.Profile -> Icons.Filled.Person
                        }
                        NavigationBarItem(
                            selected = currentTab == tab,
                            onClick = { currentTab = tab },
                            icon = { Icon(icon, contentDescription = tab.label) },
                            label = { Text(tab.label) },
                        )
                    }
                }
            }
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
        ) {
            if (selectedAlbumId != null) {
                AlbumDetailScreen(
                    albumId = selectedAlbumId,
                    album = selectedAlbum,
                    state = state,
                    onRefresh = { viewModel.openAlbum(selectedAlbumId) },
                    onToggleFavorite = { album -> viewModel.toggleFavorite(album) },
                    onSubmitReview = { rating, content ->
                        viewModel.submitOrUpdateReview(selectedAlbumId, rating, content)
                    },
                    onDeleteReview = { reviewId ->
                        viewModel.deleteReview(reviewId, selectedAlbumId)
                    },
                    onGoToLogin = {
                        viewModel.closeAlbum()
                        currentTab = AppTab.Profile
                    },
                )
            } else {
                when (currentTab) {
                    AppTab.Explore -> ExploreScreen(
                        state = state,
                        onQueryChange = viewModel::onSearchQueryChange,
                        onTypeChange = viewModel::onSearchTypeChange,
                        onGenreChange = viewModel::onGenreChange,
                        onSearch = { viewModel.submitSearch(offset = 0) },
                        onPageChange = { viewModel.submitSearch(offset = it) },
                        onRetryFeatured = viewModel::loadFeaturedAlbums,
                        onToggleFavorite = viewModel::toggleFavorite,
                        onOpenAlbum = { viewModel.openAlbum(it.albumId) },
                    )
                    AppTab.Journal -> JournalScreen(
                        state = state,
                        onRefreshReviews = viewModel::loadUserReviews,
                        onOpenAlbum = { viewModel.openAlbum(it) },
                        onToggleFavorite = viewModel::toggleFavorite,
                        onDeleteReview = { rev -> viewModel.deleteReview(rev.reviewId, rev.albumId) },
                        onGoToExplore = { currentTab = AppTab.Explore },
                        onGoToProfile = { currentTab = AppTab.Profile },
                    )
                    AppTab.Profile -> ProfileScreen(
                        state = state,
                        onLogin = viewModel::login,
                        onRegister = viewModel::register,
                        onClearError = viewModel::clearAuthError,
                        onLogout = viewModel::logout,
                        onOpenServerSettings = { showServerDialog = true },
                    )
                }
            }
        }
    }

    if (showServerDialog) {
        ServerSettingsDialog(
            currentUrl = state.apiBaseUrl,
            onDismiss = { showServerDialog = false },
            onSave = { url ->
                viewModel.updateServerUrl(url)
                showServerDialog = false
            },
        )
    }
}

@Composable
private fun ServerSettingsDialog(
    currentUrl: String,
    onDismiss: () -> Unit,
    onSave: (String) -> Unit,
) {
    var input by remember(currentUrl) { mutableStateOf(currentUrl) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Server API URL") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    "Default for Android Studio Emulator grading is http://10.0.2.2:3000/api.",
                    style = MaterialTheme.typography.bodySmall,
                    color = InkMuted,
                )
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    label = { Text("API Base URL") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { input = MusicJournalApi.DEFAULT_EMULATOR_API_URL },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 6.dp),
                    ) {
                        Text("10.0.2.2:3000", maxLines = 1, style = MaterialTheme.typography.labelSmall)
                    }
                    OutlinedButton(
                        onClick = { input = MusicJournalApi.RAILWAY_API_URL },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 6.dp),
                    ) {
                        Text("Railway API", maxLines = 1, style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = { onSave(input) }) {
                Text("Save & Test")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        },
    )
}

private val EXPLORE_GENRES = listOf(
    "All", "Pop", "Hip-Hop", "R&B", "Rock", "Alternative", "Indie",
    "Electronic", "Jazz", "K-Pop", "J-Pop", "Country", "Latin",
    "Classical", "Soul", "Metal", "Soundtrack",
)

@Composable
private fun ExploreScreen(
    state: MusicJournalUiState,
    onQueryChange: (String) -> Unit,
    onTypeChange: (String) -> Unit,
    onGenreChange: (String) -> Unit,
    onSearch: () -> Unit,
    onPageChange: (Int) -> Unit,
    onRetryFeatured: () -> Unit,
    onToggleFavorite: (Album) -> Unit,
    onOpenAlbum: (Album) -> Unit,
) {
    var genreMenuExpanded by remember { mutableStateOf(false) }
    val isSearching = state.searchQuery.isNotBlank() || state.selectedGenre != "All"
    val albums = if (isSearching) state.searchResults else state.featuredAlbums
    val isLoading = if (isSearching) state.searchLoading else state.featuredLoading
    val error = if (isSearching) state.searchError else state.featuredError

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "Explore Spotify Albums",
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    OutlinedTextField(
                        value = state.searchQuery,
                        onValueChange = onQueryChange,
                        placeholder = { Text("Search albums or artists...") },
                        singleLine = true,
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                        keyboardActions = KeyboardActions(onSearch = { onSearch() }),
                        modifier = Modifier.weight(1f),
                    )
                    Button(
                        onClick = onSearch,
                        enabled = !state.searchLoading && isSearching,
                        modifier = Modifier.height(54.dp),
                    ) {
                        Text("Go")
                    }
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                ) {
                    listOf("all" to "All", "album" to "Album", "artist" to "Artist").forEach { (value, label) ->
                        FilterChip(
                            selected = state.searchType == value,
                            onClick = { onTypeChange(value) },
                            label = { Text(label) },
                        )
                    }
                    Box {
                        FilterChip(
                            selected = state.selectedGenre != "All",
                            onClick = { genreMenuExpanded = true },
                            label = { Text("Genre: ${state.selectedGenre}") },
                            trailingIcon = {
                                Icon(
                                    Icons.Filled.ArrowDropDown,
                                    contentDescription = "Choose genre",
                                    modifier = Modifier.size(18.dp),
                                )
                            },
                        )
                        DropdownMenu(
                            expanded = genreMenuExpanded,
                            onDismissRequest = { genreMenuExpanded = false },
                        ) {
                            EXPLORE_GENRES.forEach { genreName ->
                                DropdownMenuItem(
                                    text = { Text(genreName) },
                                    onClick = {
                                        genreMenuExpanded = false
                                        onGenreChange(genreName)
                                    },
                                )
                            }
                        }
                    }
                }
            }
        }

        if (error != null) {
            item {
                ErrorCard(
                    message = error,
                    onRetry = { if (isSearching) onSearch() else onRetryFeatured() },
                )
            }
        } else if (isLoading) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 32.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    CircularProgressIndicator(color = BrandViolet)
                }
            }
        } else if (albums.isEmpty()) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = CardSurface),
                    border = BorderStroke(1.dp, BorderHairline),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = if (isSearching && state.hasSearched) {
                            "No albums found for \"${state.searchQuery.trim()}\"."
                        } else {
                            "No albums available right now."
                        },
                        color = InkMuted,
                        modifier = Modifier.padding(18.dp),
                    )
                }
            }
        } else {
            item {
                Text(
                    text = if (isSearching) {
                        "Results ${state.searchOffset + 1}–${state.searchOffset + albums.size}"
                    } else {
                        "Featured Spotify Albums"
                    },
                    style = MaterialTheme.typography.titleSmall,
                    color = InkMuted,
                )
            }
            items(albums, key = { it.albumId }) { album ->
                val isFav = album.albumId in state.favoriteAlbumIds
                AlbumCard(
                    album = album,
                    isFavorite = isFav,
                    onToggleFavorite = { onToggleFavorite(album) },
                    onClick = { onOpenAlbum(album) },
                )
            }
            if (isSearching) {
                item {
                    val isGenreMode = state.searchQuery.isBlank() && state.selectedGenre != "All"
                    val canPrev = state.searchOffset > 0
                    val canNext = if (isGenreMode) {
                        val nextPageIdx = (state.searchOffset / MusicJournalViewModel.PAGE_LIMIT) + 1
                        val rosterSize = MusicJournalViewModel.GENRE_ARTISTS[state.selectedGenre]?.size ?: 0
                        nextPageIdx * MusicJournalViewModel.ARTISTS_PER_BATCH < rosterSize
                    } else {
                        albums.size == MusicJournalViewModel.PAGE_LIMIT &&
                            state.searchOffset + MusicJournalViewModel.PAGE_LIMIT <= MusicJournalViewModel.MAX_OFFSET
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 4.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        OutlinedButton(
                            onClick = { onPageChange((state.searchOffset - MusicJournalViewModel.PAGE_LIMIT).coerceAtLeast(0)) },
                            enabled = canPrev,
                        ) {
                            Text("Previous")
                        }
                        OutlinedButton(
                            onClick = { onPageChange(state.searchOffset + MusicJournalViewModel.PAGE_LIMIT) },
                            enabled = canNext,
                        ) {
                            Text("Next")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AlbumCard(
    album: Album,
    isFavorite: Boolean,
    onToggleFavorite: () -> Unit,
    onClick: () -> Unit,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, BorderHairline),
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            AlbumCover(
                imageUrl = album.imageUrl,
                title = album.title,
                modifier = Modifier
                    .size(74.dp)
                    .clip(RoundedCornerShape(12.dp)),
            )
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                    text = album.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = buildString {
                        append(album.artistName)
                        if (album.releaseYear.isNotBlank()) append(" • ${album.releaseYear}")
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = InkMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = buildString {
                        append(album.albumType.replaceFirstChar { it.uppercase() })
                        if (album.totalTracks != null) append(" • ${album.totalTracks} ${if (album.totalTracks == 1) "track" else "tracks"}")
                    },
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted,
                )
            }
            IconButton(onClick = onToggleFavorite) {
                Icon(
                    imageVector = if (isFavorite) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder,
                    contentDescription = if (isFavorite) "Remove favorite" else "Add favorite",
                    tint = if (isFavorite) BrandViolet else InkMuted,
                )
            }
        }
    }
}

@Composable
private fun AlbumDetailScreen(
    albumId: String,
    album: Album?,
    state: MusicJournalUiState,
    onRefresh: () -> Unit,
    onToggleFavorite: (Album) -> Unit,
    onSubmitReview: (Int, String) -> Unit,
    onDeleteReview: (Int) -> Unit,
    onGoToLogin: () -> Unit,
) {
    val context = LocalContext.current
    val numericUserId = state.user?.numericUserId
    val myReview = numericUserId?.let { uid -> state.albumReviews.find { it.userId == uid } }

    var rating by remember(albumId, myReview?.reviewId) { mutableIntStateOf(myReview?.rating ?: 5) }
    var reviewText by remember(albumId, myReview?.reviewId) { mutableStateOf(myReview?.review.orEmpty()) }

    LaunchedEffect(myReview?.reviewId, myReview?.rating, myReview?.review) {
        if (myReview != null) {
            rating = myReview.rating
            reviewText = myReview.review
        }
    }

    if (album == null && state.selectedAlbumLoading) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = BrandViolet)
        }
        return
    }

    if (album == null) {
        Box(modifier = Modifier.padding(16.dp)) {
            ErrorCard(
                message = state.selectedAlbumError ?: "Album not found.",
                onRetry = onRefresh,
            )
        }
        return
    }

    val isFav = album.albumId in state.favoriteAlbumIds

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = CardSurface),
                border = BorderStroke(1.dp, BorderHairline),
                shape = RoundedCornerShape(18.dp),
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    AlbumCover(
                        imageUrl = album.imageUrl,
                        title = album.title,
                        modifier = Modifier
                            .fillMaxWidth()
                            .aspectRatio(1f)
                            .clip(RoundedCornerShape(14.dp)),
                    )
                    Surface(color = SoftSurface, shape = RoundedCornerShape(999.dp)) {
                        Text(
                            text = buildString {
                                append(album.albumType.replaceFirstChar { it.uppercase() })
                                if (album.totalTracks != null) append(" • ${album.totalTracks} tracks")
                            },
                            style = MaterialTheme.typography.labelMedium,
                            color = BrandViolet,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
                        )
                    }
                    Text(
                        text = album.title,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = buildString {
                            append(album.artistName)
                            if (album.releaseDate.isNotBlank()) append(" • Released ${album.releaseDate}")
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkMuted,
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = if (state.albumAverageRating != null) Icons.Filled.Star else Icons.Outlined.StarOutline,
                            contentDescription = null,
                            tint = StarAmber,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (state.albumAverageRating != null) {
                                String.format(
                                    Locale.US,
                                    "%.1f avg (%d reviews)",
                                    state.albumAverageRating,
                                    state.albumReviewCount,
                                )
                            } else {
                                "No ratings yet"
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Button(
                            onClick = { onToggleFavorite(album) },
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(
                                if (isFav) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(if (isFav) "Favorited" else "Favorite")
                        }
                        if (album.spotifyUrl.isNotBlank()) {
                            OutlinedButton(
                                onClick = {
                                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(album.spotifyUrl))
                                    context.startActivity(intent)
                                },
                                modifier = Modifier.weight(1f),
                            ) {
                                Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Spotify")
                            }
                        }
                    }
                }
            }
        }

        // Live Tracklist Section (GET /api/albums/:albumId)
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (album.tracks.isNotEmpty()) "Tracklist (${album.tracks.size})" else "Tracklist",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                )
                IconButton(onClick = onRefresh, modifier = Modifier.size(32.dp)) {
                    Icon(Icons.Filled.Refresh, contentDescription = "Refresh album")
                }
            }
        }

        if (state.selectedAlbumError != null) {
            item {
                ErrorCard(message = state.selectedAlbumError, onRetry = onRefresh)
            }
        }

        if (state.selectedAlbumLoading && album.tracks.isEmpty()) {
            item {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = BrandViolet)
                    Text("Loading tracklist...", color = InkMuted, style = MaterialTheme.typography.bodySmall)
                }
            }
        } else if (album.tracks.isEmpty()) {
            item { Text("No tracks returned for this album.", color = InkMuted) }
        } else {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = CardSurface),
                    border = BorderStroke(1.dp, BorderHairline),
                    shape = RoundedCornerShape(14.dp),
                ) {
                    Column {
                        album.tracks.forEachIndexed { idx, track ->
                            TrackRow(track = track, fallbackNumber = idx + 1)
                            if (idx < album.tracks.lastIndex) {
                                HorizontalDivider(color = BorderHairline)
                            }
                        }
                    }
                }
            }
        }

        // Write / Edit Review Section (Server-synced MySQL)
        item {
            Text(
                text = if (myReview != null) "Edit Your Review" else "Write a Review",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
            )
        }

        item {
            if (state.user == null) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = SoftSurface),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier
                            .padding(14.dp)
                            .fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text("Log in to post a review.", modifier = Modifier.weight(1f))
                        TextButton(onClick = onGoToLogin) { Text("Log In") }
                    }
                }
            } else {
                Card(
                    colors = CardDefaults.cardColors(containerColor = CardSurface),
                    border = BorderStroke(1.dp, BorderHairline),
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Rating: ", style = MaterialTheme.typography.bodyMedium)
                            for (star in 1..5) {
                                IconButton(
                                    onClick = { rating = star },
                                    modifier = Modifier.size(36.dp),
                                ) {
                                    Icon(
                                        imageVector = if (star <= rating) Icons.Filled.Star else Icons.Outlined.StarOutline,
                                        contentDescription = "$star stars",
                                        tint = StarAmber,
                                    )
                                }
                            }
                        }
                        OutlinedTextField(
                            value = reviewText,
                            onValueChange = { reviewText = it },
                            label = { Text("What did you think of ${album.title}?") },
                            minLines = 3,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        state.reviewFeedback?.let {
                            Text(
                                text = it,
                                style = MaterialTheme.typography.bodySmall,
                                color = if (state.reviewFeedbackIsError) OfflineRed else OnlineGreen,
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { onSubmitReview(rating, reviewText) },
                                enabled = !state.reviewSubmitting && reviewText.isNotBlank(),
                            ) {
                                Text(
                                    when {
                                        state.reviewSubmitting -> "Saving..."
                                        myReview != null -> "Update Review"
                                        else -> "Post Review"
                                    },
                                )
                            }
                            if (myReview != null) {
                                OutlinedButton(
                                    onClick = { onDeleteReview(myReview.reviewId) },
                                    enabled = !state.reviewSubmitting,
                                ) {
                                    Icon(
                                        Icons.Filled.DeleteOutline,
                                        contentDescription = null,
                                        tint = OfflineRed,
                                        modifier = Modifier.size(16.dp),
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text("Delete", color = OfflineRed)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Community Reviews
        item {
            Text(
                "Community Reviews (${state.albumReviewCount})",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
            )
        }

        if (state.albumReviewsError != null) {
            item {
                ErrorCard(message = state.albumReviewsError, onRetry = onRefresh)
            }
        } else if (state.albumReviewsLoading && state.albumReviews.isEmpty()) {
            item {
                Text("Loading reviews...", color = InkMuted)
            }
        } else if (state.albumReviews.isEmpty()) {
            item {
                Text("No reviews yet. Be the first!", color = InkMuted)
            }
        } else {
            items(state.albumReviews, key = { it.reviewId }) { rev ->
                ReviewCard(
                    title = rev.displayName.ifBlank { "User #${rev.userId}" },
                    review = rev,
                    canDelete = numericUserId == rev.userId,
                    onDelete = { onDeleteReview(rev.reviewId) },
                )
            }
        }
    }
}

@Composable
private fun TrackRow(track: Track, fallbackNumber: Int) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(
            text = "${track.trackNumber ?: fallbackNumber}.",
            style = MaterialTheme.typography.bodySmall,
            color = InkMuted,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.width(24.dp),
        )
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = track.name,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Medium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = track.artistName,
                style = MaterialTheme.typography.bodySmall,
                color = InkMuted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        if (track.formattedDuration.isNotBlank()) {
            Text(
                text = track.formattedDuration,
                style = MaterialTheme.typography.bodySmall,
                color = InkMuted,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun JournalScreen(
    state: MusicJournalUiState,
    onRefreshReviews: () -> Unit,
    onOpenAlbum: (String) -> Unit,
    onToggleFavorite: (Album) -> Unit,
    onDeleteReview: (Review) -> Unit,
    onGoToExplore: () -> Unit,
    onGoToProfile: () -> Unit,
) {
    var selectedSegment by remember { mutableIntStateOf(0) }
    val favoriteAlbums = state.favoriteAlbumIds.mapNotNull { state.albumCache[it] }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("My Journal", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    if (state.user != null) {
                        IconButton(onClick = onRefreshReviews) {
                            Icon(Icons.Filled.Refresh, contentDescription = "Refresh reviews")
                        }
                    }
                }
                Text(
                    "Your personal album reviews and favorite albums.",
                    style = MaterialTheme.typography.bodySmall,
                    color = InkMuted,
                )
                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    SegmentedButton(
                        selected = selectedSegment == 0,
                        onClick = { selectedSegment = 0 },
                        shape = SegmentedButtonDefaults.itemShape(0, 2),
                    ) {
                        Text("Reviews (${state.userReviews.size})")
                    }
                    SegmentedButton(
                        selected = selectedSegment == 1,
                        onClick = { selectedSegment = 1 },
                        shape = SegmentedButtonDefaults.itemShape(1, 2),
                    ) {
                        Text("Favorites (${favoriteAlbums.size})")
                    }
                }
            }
        }

        if (selectedSegment == 0) {
            if (state.user == null) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = SoftSurface)) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Sign in on Profile to view your synced reviews.")
                            Button(onClick = onGoToProfile) { Text("Go to Profile") }
                        }
                    }
                }
            } else if (state.userReviewsError != null) {
                item {
                    ErrorCard(message = state.userReviewsError, onRetry = onRefreshReviews)
                }
            } else if (state.userReviewsLoading && state.userReviews.isEmpty()) {
                item {
                    Box(modifier = Modifier.fillMaxWidth().padding(vertical = 24.dp), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = BrandViolet)
                    }
                }
            } else if (state.userReviews.isEmpty()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = CardSurface),
                        border = BorderStroke(1.dp, BorderHairline),
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("No reviews yet.", color = InkMuted)
                            OutlinedButton(onClick = onGoToExplore) { Text("Explore Albums") }
                        }
                    }
                }
            } else {
                items(state.userReviews, key = { it.reviewId }) { rev ->
                    val cached = state.albumCache[rev.albumId]
                    ReviewCard(
                        title = cached?.title ?: "Album ${rev.albumId}",
                        subtitle = cached?.artistName,
                        review = rev,
                        canDelete = true,
                        onDelete = { onDeleteReview(rev) },
                        onClick = { onOpenAlbum(rev.albumId) },
                    )
                }
            }
        } else {
            if (favoriteAlbums.isEmpty()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = CardSurface),
                        border = BorderStroke(1.dp, BorderHairline),
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("No favorite albums yet.", color = InkMuted)
                            OutlinedButton(onClick = onGoToExplore) { Text("Explore Albums") }
                        }
                    }
                }
            } else {
                items(favoriteAlbums, key = { it.albumId }) { album ->
                    AlbumCard(
                        album = album,
                        isFavorite = true,
                        onToggleFavorite = { onToggleFavorite(album) },
                        onClick = { onOpenAlbum(album.albumId) },
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ProfileScreen(
    state: MusicJournalUiState,
    onLogin: (String, String) -> Unit,
    onRegister: (String, String, String) -> Unit,
    onClearError: () -> Unit,
    onLogout: () -> Unit,
    onOpenServerSettings: () -> Unit,
) {
    val user = state.user
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (user == null) {
            item {
                var isRegister by remember { mutableStateOf(false) }
                var username by remember { mutableStateOf("") }
                var displayName by remember { mutableStateOf("") }
                var password by remember { mutableStateOf("") }

                Card(
                    colors = CardDefaults.cardColors(containerColor = CardSurface),
                    border = BorderStroke(1.dp, BorderHairline),
                    shape = RoundedCornerShape(18.dp),
                ) {
                    Column(
                        modifier = Modifier.padding(18.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Text(
                            if (isRegister) "Create Account" else "Sign In",
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            "Connected to ${state.apiBaseUrl}",
                            style = MaterialTheme.typography.bodySmall,
                            color = InkMuted,
                        )
                        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                            SegmentedButton(
                                selected = !isRegister,
                                onClick = {
                                    isRegister = false
                                    onClearError()
                                },
                                shape = SegmentedButtonDefaults.itemShape(0, 2),
                            ) { Text("Login") }
                            SegmentedButton(
                                selected = isRegister,
                                onClick = {
                                    isRegister = true
                                    onClearError()
                                },
                                shape = SegmentedButtonDefaults.itemShape(1, 2),
                            ) { Text("Register") }
                        }
                        OutlinedTextField(
                            value = username,
                            onValueChange = { username = it },
                            label = { Text("Username") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        if (isRegister) {
                            OutlinedTextField(
                                value = displayName,
                                onValueChange = { displayName = it },
                                label = { Text("Display Name") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Password") },
                            singleLine = true,
                            visualTransformation = PasswordVisualTransformation(),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        state.authError?.let {
                            Text(it, color = OfflineRed, style = MaterialTheme.typography.bodySmall)
                        }
                        Button(
                            onClick = {
                                if (isRegister) {
                                    onRegister(username, displayName, password)
                                } else {
                                    onLogin(username, password)
                                }
                            },
                            enabled = !state.authLoading &&
                                username.isNotBlank() &&
                                password.isNotBlank() &&
                                (!isRegister || displayName.isNotBlank()),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            if (state.authLoading) {
                                CircularProgressIndicator(
                                    color = Color.White,
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(18.dp),
                                )
                            } else {
                                Text(if (isRegister) "Create Account" else "Sign In")
                            }
                        }
                    }
                }
            }
        } else {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = CardSurface),
                    border = BorderStroke(1.dp, BorderHairline),
                    shape = RoundedCornerShape(18.dp),
                ) {
                    Column(
                        modifier = Modifier.padding(18.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(54.dp)
                                    .clip(CircleShape)
                                    .background(BrandViolet),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = user.displayName.firstOrNull()?.uppercase() ?: "?",
                                    color = Color.White,
                                    style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                            Column {
                                Text(user.displayName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                                Text("@${user.username}", color = InkMuted, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                        HorizontalDivider(color = BorderHairline)
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                            StatBox("Reviews", state.userReviews.size.toString(), Modifier.weight(1f))
                            StatBox("Favorites", state.favoriteAlbumIds.size.toString(), Modifier.weight(1f))
                        }
                        OutlinedButton(onClick = onLogout, modifier = Modifier.fillMaxWidth()) {
                            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Log Out")
                        }
                    }
                }
            }
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = CardSurface),
                border = BorderStroke(1.dp, BorderHairline),
                shape = RoundedCornerShape(16.dp),
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Backend Connection", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                    Text(state.apiBaseUrl, style = MaterialTheme.typography.bodySmall, color = InkMuted)
                    TextButton(onClick = onOpenServerSettings, contentPadding = PaddingValues(0.dp)) {
                        Text("Change Server URL")
                    }
                }
            }
        }
    }
}

@Composable
private fun StatBox(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(
        color = SoftSurface,
        shape = RoundedCornerShape(12.dp),
        modifier = modifier,
    ) {
        Column(
            modifier = Modifier.padding(vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = BrandViolet)
            Text(label, style = MaterialTheme.typography.labelMedium, color = InkMuted)
        }
    }
}

@Composable
private fun ReviewCard(
    title: String,
    subtitle: String? = null,
    review: Review,
    canDelete: Boolean,
    onDelete: () -> Unit,
    onClick: (() -> Unit)? = null,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, BorderHairline),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = title,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (!subtitle.isNullOrBlank()) {
                        Text(
                            text = subtitle,
                            style = MaterialTheme.typography.bodySmall,
                            color = InkMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    repeat(review.rating) {
                        Icon(
                            Icons.Filled.Star,
                            contentDescription = null,
                            tint = StarAmber,
                            modifier = Modifier.size(14.dp),
                        )
                    }
                    if (canDelete) {
                        IconButton(onClick = onDelete, modifier = Modifier.size(28.dp)) {
                            Icon(
                                Icons.Filled.DeleteOutline,
                                contentDescription = "Delete review",
                                tint = OfflineRed,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                    }
                }
            }
            Text(review.review, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun AlbumCover(imageUrl: String, title: String, modifier: Modifier = Modifier) {
    if (imageUrl.isNotBlank()) {
        AsyncImage(
            model = imageUrl,
            contentDescription = title,
            contentScale = ContentScale.Crop,
            modifier = modifier.background(SoftSurface),
        )
    } else {
        Box(
            modifier = modifier.background(SoftSurface),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = Icons.Filled.Album,
                contentDescription = null,
                tint = BrandViolet,
                modifier = Modifier.size(32.dp),
            )
        }
    }
}

@Composable
private fun ErrorCard(message: String, onRetry: () -> Unit) {
    Card(
        colors = CardDefaults.cardColors(containerColor = OfflineRed.copy(alpha = 0.08f)),
        border = BorderStroke(1.dp, OfflineRed.copy(alpha = 0.3f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(message, color = OfflineRed, style = MaterialTheme.typography.bodySmall)
            OutlinedButton(onClick = onRetry) {
                Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Retry")
            }
        }
    }
}
