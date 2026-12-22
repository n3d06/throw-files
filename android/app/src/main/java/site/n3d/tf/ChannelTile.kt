package site.n3d.tf

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import android.util.Log
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * The Quick Settings tile: on while a channel is joined. Tapping it leaves the
 * channel, or goes back to the most recent one; holding it opens the app.
 */
class ChannelTile : TileService() {
    private val client get() = (application as App).client
    private val scope = MainScope()
    private var refresh: Job? = null

    override fun onStartListening() {
        refresh?.cancel()
        // Polls while the panel is open: Compose only delivers state changes
        // (snapshotFlow) once a screen has been shown, and there may be none.
        refresh = scope.launch {
            var shown: Pair<Int, String>? = null
            while (true) {
                val now = look()
                if (now != shown) { show(now); shown = now }
                delay(300)
            }
        }
    }

    override fun onStopListening() {
        refresh?.cancel()
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    override fun onClick() {
        if (client.channel != null) {
            client.leave()
            return
        }
        val recent = client.recentChannel
        if (recent == null) {
            open(Intent(this, MainActivity::class.java))
            return
        }
        try {
            // Before joining: some Android versions refuse to start it from a
            // tile, and without it the connection would soon be killed.
            ConnectionService.start(this, recent)
            client.join(recent)
        } catch (e: IllegalStateException) {
            Log.w("ChannelTile", "joining on screen instead", e)
            open(Intent(Intent.ACTION_VIEW, Uri.parse("$SITE/?channel=$recent"), this, MainActivity::class.java))
        }
    }

    /** The tile's state and the line under its name. */
    private fun look(): Pair<Int, String> {
        val channel = client.channel
            ?: return Tile.STATE_INACTIVE to (client.recentChannel ?: "No channel")
        return Tile.STATE_ACTIVE to when (client.conn) {
            Conn.Open -> channel
            Conn.Failed -> "Offline"
            else -> "Connecting"
        }
    }

    private fun show(look: Pair<Int, String>) {
        val tile = qsTile ?: return
        tile.state = look.first
        tile.subtitle = look.second
        tile.updateTile()
    }

    /** Closes the panel and opens a screen of the app. */
    @SuppressLint("StartActivityAndCollapseDeprecated")
    private fun open(screen: Intent) {
        screen.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startActivityAndCollapse(PendingIntent.getActivity(this, 0, screen, PendingIntent.FLAG_IMMUTABLE))
        } else {
            @Suppress("DEPRECATION")
            startActivityAndCollapse(screen)
        }
    }
}
