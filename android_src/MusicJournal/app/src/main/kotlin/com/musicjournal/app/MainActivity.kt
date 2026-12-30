package com.musicjournal.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.lifecycle.viewmodel.compose.viewModel
import com.musicjournal.app.ui.MusicJournalApp
import com.musicjournal.app.ui.theme.MusicJournalTheme
import com.musicjournal.app.viewmodel.MusicJournalViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MusicJournalTheme {
                val vm: MusicJournalViewModel = viewModel()
                MusicJournalApp(viewModel = vm)
            }
        }
    }
}
