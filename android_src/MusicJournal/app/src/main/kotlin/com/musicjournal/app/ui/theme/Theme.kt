package com.musicjournal.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BrandViolet = Color(0xFF8274EC)
val BrandVioletDark = Color(0xFF6353D8)
val WarmBackground = Color(0xFFFFFDF5)
val CardSurface = Color(0xFFFFFFFF)
val SoftSurface = Color(0xFFF6F4FF)
val InkPrimary = Color(0xFF18181B)
val InkMuted = Color(0xFF6B7280)
val StarAmber = Color(0xFFF59E0B)
val OnlineGreen = Color(0xFF16A34A)
val OfflineRed = Color(0xFFDC2626)
val BorderHairline = Color(0xFFE5E1D6)

private val MusicJournalColorScheme = lightColorScheme(
    primary = BrandViolet,
    onPrimary = Color.White,
    primaryContainer = SoftSurface,
    onPrimaryContainer = BrandVioletDark,
    secondary = Color(0xFFC27AFF),
    onSecondary = Color.White,
    background = WarmBackground,
    onBackground = InkPrimary,
    surface = CardSurface,
    onSurface = InkPrimary,
    surfaceVariant = Color(0xFFF4F1E8),
    onSurfaceVariant = InkMuted,
    outline = BorderHairline,
    error = OfflineRed,
)

@Composable
fun MusicJournalTheme(
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = MusicJournalColorScheme,
        typography = Typography,
        content = content,
    )
}
