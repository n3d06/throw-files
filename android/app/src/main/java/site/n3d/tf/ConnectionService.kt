package site.n3d.tf

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Keeps the channel connection and any transfer running while the app is in
 * the background, with an ongoing notification that has a Leave button.
 * Runs exactly while a channel is joined (see App).
 */
class ConnectionService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val app = application as App
        if (intent?.action == ACTION_LEAVE) {
            app.client.leave() // leaving stops this service through App
            return START_NOT_STICKY
        }
        val channel = intent?.getStringExtra(EXTRA_CHANNEL) ?: run { stopSelf(); return START_NOT_STICKY }
        val leave = PendingIntent.getService(
            this, 1, Intent(this, ConnectionService::class.java).setAction(ACTION_LEAVE), PendingIntent.FLAG_IMMUTABLE,
        )
        val n = NotificationCompat.Builder(this, CHANNEL_CONNECTION)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("On channel $channel")
            .setContentText("Other devices can send you files.")
            .setContentIntent(app.openAppIntent())
            .addAction(0, "Leave", leave)
            .setOngoing(true)
            .build()
        ServiceCompat.startForeground(this, NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        // Not sticky: if Android kills the process, the client is gone too.
        return START_NOT_STICKY
    }

    /** Android 15 caps data-sync services at 6 hours a day: leave the channel then. */
    override fun onTimeout(startId: Int, fgsType: Int) {
        (application as App).client.leave()
        stopSelf()
    }

    companion object {
        private const val NOTIFICATION_ID = 1
        private const val ACTION_LEAVE = "site.n3d.tf.LEAVE"
        private const val EXTRA_CHANNEL = "channel"

        fun start(context: Context, channel: String) = ContextCompat.startForegroundService(
            context, Intent(context, ConnectionService::class.java).putExtra(EXTRA_CHANNEL, channel),
        )

        fun stop(context: Context) = context.stopService(Intent(context, ConnectionService::class.java))
    }
}
